-- ----------------------------------------------------------------------------
-- MANVASAM Phase 2 — Migration 5
-- 202612140005_phase2_capacity_hold_expiry.sql
--
-- Module 3 review: a booking_capacity_holds row is released only when the
-- booking reaches 'cancelled'. A request that sits in 'awaiting_host_response'
-- and is never answered therefore reserves seats for ever. This adds an explicit
-- expiry so an unanswered request cannot hold a village's capacity indefinitely,
-- while a confirmed booking keeps its reservation.
--
-- Design:
--   * bookings.hold_expires_at is stamped by the insert guard (7 days).
--   * release_expired_capacity_holds() cancels expired requests and deletes
--     their holds. It is idempotent and safe to run repeatedly.
--   * reserve_booking_capacity() calls the same sweep for the village it is
--     about to book, so capacity self-heals without a scheduled job.
--
-- Additive: one nullable column, one function, and a replacement of the
-- capacity function. No previously applied migration is edited.
-- It has NOT been applied to any hosted Supabase project.
-- ----------------------------------------------------------------------------

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS hold_expires_at timestamptz;

COMMENT ON COLUMN public.bookings.hold_expires_at IS
  'When an unanswered request stops reserving capacity. Cleared on a decision.';

-- ----------------------------------------------------------------------------
-- Stamp the expiry on insert, and clear it once a decision is taken.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_booking_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    NEW.tourist_user_id := auth.uid();
    NEW.status := 'submitted';
    NEW.quotation_status := 'preliminary_pending_verification';
    NEW.total_amount_inr := 0;
    NEW.farmer_allocation_inr := 0;
    NEW.accommodation_allocation_inr := 0;
    NEW.mitra_allocation_inr := 0;
    NEW.transport_allocation_inr := 0;
    NEW.meal_allocation_inr := 0;
    NEW.platform_fee_inr := 0;
    NEW.host_decision := 'pending';
    NEW.host_decided_at := NULL;
    NEW.host_decision_by_user_id := NULL;
    NEW.host_decision_mode := NULL;
    NEW.host_confirmation_channel := NULL;
    NEW.host_decision_note := NULL;
    NEW.cancelled_at := NULL;
  END IF;

  -- Capacity is enforced for every authenticated write. Inserts made with the
  -- service role (auth.uid() IS NULL: seeds, migrations, admin tooling) skip
  -- reservation, and are therefore never a public booking path.
  IF auth.uid() IS NOT NULL THEN
    PERFORM public.reserve_booking_capacity(
      NEW.id,
      NEW.village_id,
      NEW.farmer_id,
      NEW.accommodation_id,
      NEW.arrival_date,
      NEW.departure_date,
      NEW.visitor_count
    );

    IF NOT public.is_admin() THEN
      -- Capacity passed, so the request moves straight to the host's queue and
      -- holds seats for one week unless the host answers first.
      NEW.status := 'awaiting_host_response';
      NEW.hold_expires_at := now() + interval '7 days';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- A decision ends the provisional hold window.
CREATE OR REPLACE FUNCTION public.clear_hold_expiry_on_decision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status NOT IN ('awaiting_host_response', 'submitted', 'capacity_validation') THEN
    NEW.hold_expires_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clear_hold_expiry ON public.bookings;
CREATE TRIGGER trg_clear_hold_expiry
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.clear_hold_expiry_on_decision();

-- ----------------------------------------------------------------------------
-- Expiry sweep
--   Cancels unanswered requests whose window has passed and frees their seats.
--   SECURITY DEFINER so it works from any caller; the status transition it uses
--   (awaiting_host_response -> cancelled) is legal in the graph, so the guards
--   stay intact rather than being bypassed.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_expired_capacity_holds(
  p_village_id uuid DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_released integer := 0;
  v_booking record;
BEGIN
  FOR v_booking IN
    SELECT b.id, b.booking_reference
      FROM public.bookings b
     WHERE b.status = 'awaiting_host_response'
       AND b.hold_expires_at IS NOT NULL
       AND b.hold_expires_at < now()
       AND (p_village_id IS NULL OR b.village_id = p_village_id)
       FOR UPDATE OF b
  LOOP
    UPDATE public.bookings
       SET status = 'cancelled',
           cancellation_reason = 'Request expired without a host decision',
           cancelled_at = now()
     WHERE id = v_booking.id;

    DELETE FROM public.booking_capacity_holds WHERE booking_id = v_booking.id;

    INSERT INTO public.notifications (
      recipient_user_id, booking_id, event_type, channel, title, body, action_url
    )
    SELECT b.tourist_user_id, b.id, 'booking.expired', 'in_app',
           'Request expired',
           'Booking ' || b.booking_reference || ' expired because the host did not respond in time. The seats have been released.',
           '/bookings/' || b.booking_reference
      FROM public.bookings b
     WHERE b.id = v_booking.id;

    v_released := v_released + 1;
  END LOOP;

  RETURN v_released;
END;
$$;

GRANT EXECUTE ON FUNCTION public.release_expired_capacity_holds(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- Capacity reservation, now self-healing
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_booking_capacity(
  p_booking_id uuid,
  p_village_id uuid,
  p_farmer_id uuid,
  p_accommodation_id uuid,
  p_arrival_date date,
  p_departure_date date,
  p_visitor_count integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_capacity integer;
  v_effective integer;
  v_remaining integer;
  v_blocked boolean;
  v_host_blocked boolean;
  v_held integer;
  v_farmer_max integer;
  v_accommodation_max integer;
  v_night date;
BEGIN
  IF p_visitor_count IS NULL OR p_visitor_count < 1 THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: visitor_count must be at least 1'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_arrival_date IS NULL OR p_departure_date IS NULL OR p_departure_date <= p_arrival_date THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: departure_date must be after arrival_date'
      USING ERRCODE = 'P0001';
  END IF;

  IF (p_departure_date - p_arrival_date) > 30 THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: stays longer than 30 nights are not supported'
      USING ERRCODE = 'P0001';
  END IF;

  -- Lock the village row: concurrent booking requests for the same village
  -- queue here, so the seat sum below cannot be read stale.
  SELECT daily_visitor_capacity
    INTO v_capacity
    FROM public.villages
   WHERE id = p_village_id
     AND deleted_at IS NULL
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: village not found'
      USING ERRCODE = 'P0001';
  END IF;

  -- Free seats held by requests that were never answered.
  PERFORM public.release_expired_capacity_holds(p_village_id);

  IF p_farmer_id IS NOT NULL THEN
    SELECT max_visitors_per_session, is_accepting_bookings
      INTO v_farmer_max, v_host_blocked
      FROM public.farmer_profiles
     WHERE id = p_farmer_id
       AND deleted_at IS NULL;

    IF v_host_blocked IS FALSE THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_BLOCKED: this host has paused new booking requests'
        USING ERRCODE = 'P0001';
    END IF;

    IF v_farmer_max IS NOT NULL AND p_visitor_count > v_farmer_max THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_EXCEEDED: host accepts at most % visitors per session', v_farmer_max
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF p_accommodation_id IS NOT NULL THEN
    SELECT max_guests INTO v_accommodation_max
      FROM public.accommodations WHERE id = p_accommodation_id;
    IF v_accommodation_max IS NOT NULL AND p_visitor_count > v_accommodation_max THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_EXCEEDED: stay accepts at most % guests', v_accommodation_max
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  FOR v_night IN
    SELECT generate_series(p_arrival_date, p_departure_date - 1, interval '1 day')::date
  LOOP
    v_blocked := NULL;
    v_remaining := NULL;
    v_host_blocked := NULL;

    SELECT true, ab.remaining_capacity
      INTO v_blocked, v_remaining
      FROM public.availability_blocks ab
     WHERE ab.entity_type = 'village'
       AND ab.entity_id = p_village_id
       AND ab.block_date = v_night
       AND ab.is_blocked
     LIMIT 1;

    IF v_blocked THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_BLOCKED: the village is not accepting visitors on %', v_night
        USING ERRCODE = 'P0001';
    END IF;

    IF p_farmer_id IS NOT NULL THEN
      SELECT true
        INTO v_host_blocked
        FROM public.availability_blocks ab
       WHERE ab.entity_type = 'farmer'
         AND ab.entity_id = p_farmer_id
         AND ab.block_date = v_night
         AND ab.is_blocked
       LIMIT 1;

      IF v_host_blocked THEN
        RAISE EXCEPTION 'MANVASAM_CAPACITY_BLOCKED: the host has blocked %', v_night
          USING ERRCODE = 'P0001';
      END IF;
    END IF;

    v_effective := v_capacity;
    IF v_remaining IS NOT NULL AND (v_effective IS NULL OR v_remaining < v_effective) THEN
      v_effective := v_remaining;
    END IF;

    IF v_effective IS NOT NULL THEN
      SELECT COALESCE(SUM(h.seats), 0)
        INTO v_held
        FROM public.booking_capacity_holds h
       WHERE h.village_id = p_village_id
         AND h.hold_date = v_night;

      IF v_held + p_visitor_count > v_effective THEN
        RAISE EXCEPTION 'MANVASAM_CAPACITY_EXCEEDED: % of % seats are already held on %', v_held, v_effective, v_night
          USING ERRCODE = 'P0001';
      END IF;
    END IF;

    INSERT INTO public.booking_capacity_holds (booking_id, village_id, hold_date, seats)
    VALUES (p_booking_id, p_village_id, v_night, p_visitor_count);
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_booking_capacity(uuid, uuid, uuid, uuid, date, date, integer) FROM PUBLIC;

-- ----------------------------------------------------------------------------
-- End of migration 202612140005
-- ----------------------------------------------------------------------------
