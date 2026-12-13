-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612150001
-- Pilot capacity hardening
--
-- Checkpoint 03 found three gaps in the booking safeguards:
--
--   1. A village with daily_visitor_capacity IS NULL had no aggregate cap at all,
--      because the per-night check was skipped when the effective capacity was
--      null. A request could therefore be confirmed with no capacity configured,
--      which looks like a working cap and is not one.
--   2. reserve_booking_capacity() skipped both host checks when the farmer
--      profile lookup found no row (deleted or orphaned), so a paused or
--      over-limit host could be bypassed by a dangling farmer_id.
--   3. Nothing prevented a double submission from creating two bookings.
--
-- This migration adds:
--
--   * bookings.idempotency_key, unique per tourist, so a retried submission
--     returns the original request instead of creating a second one.
--   * assert_village_capacity_configured(), called on every transition into
--     'confirmed'. A request may still be recorded while capacity is unset — the
--     visitor is asking, not booking — but it cannot be confirmed until a field
--     officer configures a capacity.
--   * reserve_booking_capacity(): raises when a named host profile is missing or
--     withdrawn instead of silently skipping the host limit and paused check.
--   * configure_village_capacity(): the only sanctioned way to set a capacity,
--     restricted to field and super administrators, validated, and written to
--     audit_logs in the same transaction.
--
-- Additive. No existing migration is edited. No capacity value is invented: the
-- function refuses to guess and the column stays null until a human sets it.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 1. Idempotent booking submissions
-- ----------------------------------------------------------------------------
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS idempotency_key text;

COMMENT ON COLUMN public.bookings.idempotency_key IS
  'Client-generated key for one submission attempt. Unique per tourist so a retried submit returns the original request.';

CREATE UNIQUE INDEX IF NOT EXISTS bookings_tourist_idempotency_key
  ON public.bookings (tourist_user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 2. Capacity must be configured before a booking is confirmed
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assert_village_capacity_configured(p_village_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_capacity integer;
BEGIN
  SELECT daily_visitor_capacity INTO v_capacity
    FROM public.villages
   WHERE id = p_village_id AND deleted_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_UNCONFIGURED: village % is missing or withdrawn', p_village_id
      USING ERRCODE = 'P0001';
  END IF;

  IF v_capacity IS NULL THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_UNCONFIGURED: this village has no daily visitor capacity configured, so a booking cannot be confirmed yet'
      USING ERRCODE = 'P0001';
  END IF;

  IF v_capacity <= 0 THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_UNCONFIGURED: this village''s daily visitor capacity is set to %, which accepts no visitors', v_capacity
      USING ERRCODE = 'P0001';
  END IF;
END;
$$;

COMMENT ON FUNCTION public.assert_village_capacity_configured(uuid) IS
  'Raises MANVASAM_CAPACITY_UNCONFIGURED when a village has no usable daily capacity. Called on every transition into confirmed.';

-- ----------------------------------------------------------------------------
-- 3. Confirmation gate, and the host-profile checks that used to be skippable
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_booking_status_transitions()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_assigned_farmer boolean := false;
  v_is_assigned_mitra boolean := false;
  v_has_farmer_consent boolean := false;
BEGIN
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;

  -- A booking may not become confirmed against an unconfigured capacity. This
  -- runs for every caller, including administrators: it is a data-completeness
  -- gate, not an authority check.
  IF NEW.status = 'confirmed' THEN
    PERFORM public.assert_village_capacity_configured(NEW.village_id);
  END IF;

  IF auth.uid() IS NULL OR public.is_admin() THEN RETURN NEW; END IF;

  IF NOT public.booking_status_is_reachable(OLD.status, NEW.status) THEN
    RAISE EXCEPTION 'MANVASAM_BOOKING_TRANSITION_INVALID: booking cannot move from % to %', OLD.status, NEW.status USING ERRCODE = 'P0001';
  END IF;

  IF OLD.status = 'awaiting_host_response' AND NEW.status IN ('confirmed','awaiting_mitra_assignment') THEN
    SELECT EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = OLD.farmer_id AND fp.user_id = auth.uid()) INTO v_is_assigned_farmer;
    IF NOT v_is_assigned_farmer THEN
      SELECT EXISTS (SELECT 1 FROM public.booking_assignments ba JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id WHERE ba.booking_id = OLD.id AND mp.user_id = auth.uid() AND mp.is_active_mitra = true) INTO v_is_assigned_mitra;
      SELECT EXISTS (SELECT 1 FROM public.assisted_farmer_actions a WHERE a.booking_id = OLD.id AND a.farmer_explicit_decision = 'accepted') INTO v_has_farmer_consent;
      IF NOT (v_is_assigned_mitra AND v_has_farmer_consent) THEN
        RAISE EXCEPTION 'MANVASAM_BOOKING_DECISION_UNAUTHORISED: only the assigned host, or an assigned Mitra with the host recorded consent, can decide this request' USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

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
  v_capacity integer; v_effective integer; v_remaining integer; v_blocked boolean;
  v_host_blocked boolean; v_held integer; v_farmer_max integer; v_accommodation_max integer;
  v_night date; v_farmer_found boolean := false;
BEGIN
  IF p_visitor_count IS NULL OR p_visitor_count < 1 THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: visitor_count must be at least 1' USING ERRCODE = 'P0001';
  END IF;
  IF p_arrival_date IS NULL OR p_departure_date IS NULL OR p_departure_date <= p_arrival_date THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: departure_date must be after arrival_date' USING ERRCODE = 'P0001';
  END IF;
  IF (p_departure_date - p_arrival_date) > 30 THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: stays longer than 30 nights are not supported' USING ERRCODE = 'P0001';
  END IF;

  SELECT daily_visitor_capacity INTO v_capacity FROM public.villages
   WHERE id = p_village_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: village not found' USING ERRCODE = 'P0001';
  END IF;

  PERFORM public.release_expired_capacity_holds(p_village_id);

  IF p_farmer_id IS NOT NULL THEN
    SELECT max_visitors_per_session, is_accepting_bookings, true
      INTO v_farmer_max, v_host_blocked, v_farmer_found
      FROM public.farmer_profiles
     WHERE id = p_farmer_id AND deleted_at IS NULL;

    -- A named host that cannot be read is not the same as "no host limit". A
    -- withdrawn or orphaned profile must refuse the request, not pass it.
    IF NOT COALESCE(v_farmer_found, false) THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: the host profile for this request is missing or withdrawn'
        USING ERRCODE = 'P0001';
    END IF;

    IF v_host_blocked IS FALSE THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_BLOCKED: this host has paused new booking requests' USING ERRCODE = 'P0001';
    END IF;
    IF v_farmer_max IS NOT NULL AND p_visitor_count > v_farmer_max THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_EXCEEDED: host accepts at most % visitors per session', v_farmer_max USING ERRCODE = 'P0001';
    END IF;
  END IF;

  IF p_accommodation_id IS NOT NULL THEN
    SELECT max_guests INTO v_accommodation_max FROM public.accommodations WHERE id = p_accommodation_id;
    IF v_accommodation_max IS NOT NULL AND p_visitor_count > v_accommodation_max THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_EXCEEDED: stay accepts at most % guests', v_accommodation_max USING ERRCODE = 'P0001';
    END IF;
  END IF;

  FOR v_night IN SELECT generate_series(p_arrival_date, p_departure_date - 1, interval '1 day')::date LOOP
    v_blocked := NULL; v_remaining := NULL; v_host_blocked := NULL;
    SELECT true, ab.remaining_capacity INTO v_blocked, v_remaining
      FROM public.availability_blocks ab
     WHERE ab.entity_type = 'village' AND ab.entity_id = p_village_id AND ab.block_date = v_night AND ab.is_blocked LIMIT 1;
    IF v_blocked THEN
      RAISE EXCEPTION 'MANVASAM_CAPACITY_BLOCKED: the village is not accepting visitors on %', v_night USING ERRCODE = 'P0001';
    END IF;
    IF p_farmer_id IS NOT NULL THEN
      SELECT true INTO v_host_blocked FROM public.availability_blocks ab
       WHERE ab.entity_type = 'farmer' AND ab.entity_id = p_farmer_id AND ab.block_date = v_night AND ab.is_blocked LIMIT 1;
      IF v_host_blocked THEN
        RAISE EXCEPTION 'MANVASAM_CAPACITY_BLOCKED: the host has blocked %', v_night USING ERRCODE = 'P0001';
      END IF;
    END IF;
    v_effective := v_capacity;
    IF v_remaining IS NOT NULL AND (v_effective IS NULL OR v_remaining < v_effective) THEN
      v_effective := v_remaining;
    END IF;
    IF v_effective IS NOT NULL THEN
      SELECT COALESCE(SUM(h.seats), 0) INTO v_held FROM public.booking_capacity_holds h
       WHERE h.village_id = p_village_id AND h.hold_date = v_night;
      IF v_held + p_visitor_count > v_effective THEN
        RAISE EXCEPTION 'MANVASAM_CAPACITY_EXCEEDED: % of % seats are already held on %', v_held, v_effective, v_night USING ERRCODE = 'P0001';
      END IF;
    END IF;
    INSERT INTO public.booking_capacity_holds (booking_id, village_id, hold_date, seats)
    VALUES (p_booking_id, p_village_id, v_night, p_visitor_count);
  END LOOP;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. The sanctioned way to configure a capacity
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.configure_village_capacity(
  p_village_id uuid,
  p_capacity integer,
  p_reason text
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_previous integer;
  v_actor_role public.app_role;
BEGIN
  IF NOT (public.is_field_admin() OR public.is_super_admin()) THEN
    RAISE EXCEPTION 'MANVASAM_FORBIDDEN: only a field or super administrator may configure capacity'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_reason IS NULL OR length(trim(p_reason)) < 5 THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: a reason of at least 5 characters is required'
      USING ERRCODE = 'P0001';
  END IF;

  -- NULL clears the configuration (back to "unconfigured"); 0 is not a cap.
  IF p_capacity IS NOT NULL AND p_capacity <= 0 THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: capacity must be a positive number of visitors, or null to leave it unconfigured'
      USING ERRCODE = 'P0001';
  END IF;

  SELECT daily_visitor_capacity INTO v_previous
    FROM public.villages WHERE id = p_village_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: village not found' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.villages
     SET daily_visitor_capacity = p_capacity
   WHERE id = p_village_id;

  SELECT role_code INTO v_actor_role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1;

  INSERT INTO public.audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, severity, metadata)
  VALUES (
    auth.uid(),
    v_actor_role,
    'village.capacity.configured',
    'village',
    p_village_id,
    'warning',
    jsonb_build_object(
      'previous_capacity', v_previous,
      'new_capacity', p_capacity,
      'reason', trim(p_reason)
    )
  );

  RETURN p_capacity;
END;
$$;

COMMENT ON FUNCTION public.configure_village_capacity(uuid, integer, text) IS
  'Sets a village daily visitor capacity with a recorded reason. Field and super administrators only. Writes an audit row in the same transaction.';

-- ----------------------------------------------------------------------------
-- 5. Village verification is also an accountable action
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_village_verification(
  p_village_id uuid,
  p_status public.verification_status,
  p_note text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_previous public.verification_status;
  v_actor_role public.app_role;
BEGIN
  IF NOT (public.is_field_admin() OR public.is_super_admin()) THEN
    RAISE EXCEPTION 'MANVASAM_FORBIDDEN: only a field or super administrator may change village verification'
      USING ERRCODE = 'P0001';
  END IF;

  IF p_status = 'verified' THEN
    PERFORM public.assert_village_capacity_configured(p_village_id);
  END IF;

  SELECT verification_status INTO v_previous
    FROM public.villages WHERE id = p_village_id AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_CAPACITY_INVALID: village not found' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.villages
     SET verification_status = p_status,
         verified_at = CASE WHEN p_status = 'verified' THEN now() ELSE verified_at END,
         readiness_notes = COALESCE(NULLIF(trim(p_note), ''), readiness_notes)
   WHERE id = p_village_id;

  SELECT role_code INTO v_actor_role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1;

  INSERT INTO public.audit_logs (actor_user_id, actor_role, action, entity_type, entity_id, severity, metadata)
  VALUES (
    auth.uid(),
    v_actor_role,
    'village.verification.changed',
    'village',
    p_village_id,
    'warning',
    jsonb_build_object(
      'previous_status', v_previous,
      'new_status', p_status,
      'note', NULLIF(trim(p_note), '')
    )
  );
END;
$$;

COMMENT ON FUNCTION public.set_village_verification(uuid, public.verification_status, text) IS
  'Moves a village between verification states, refusing "verified" while capacity is unconfigured. Audited.';
