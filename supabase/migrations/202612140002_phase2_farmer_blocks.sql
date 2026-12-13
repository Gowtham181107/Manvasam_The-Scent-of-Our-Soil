-- ----------------------------------------------------------------------------
-- MANVASAM Phase 2 — Migration 2
-- 202612140002_phase2_farmer_blocks.sql
--
-- Module 2 (farmer / host portal) lets a custodian block their own dates.
-- Migration 1 only consulted village-level availability blocks, so a host's own
-- block would have been ignored by the capacity guard. This replaces
-- reserve_booking_capacity() so a custodian's block refuses new requests.
--
-- Additive: no table, column or policy is changed, and no previously applied
-- migration is edited.
-- It has NOT been applied to any hosted Supabase project.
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

  IF p_farmer_id IS NOT NULL THEN
    SELECT max_visitors_per_session, is_accepting_bookings
      INTO v_farmer_max, v_host_blocked
      FROM public.farmer_profiles
     WHERE id = p_farmer_id
       AND deleted_at IS NULL;

    -- A custodian who has paused bookings accepts none, whatever the village cap.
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

    -- The custodian's own block, set from the farmer portal.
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

-- The village snapshot must respect a host pause and host-level blocks too, so
-- a tourist is told "unavailable" before filling in the form rather than after.
CREATE OR REPLACE FUNCTION public.village_capacity_snapshot(
  p_village_id uuid,
  p_from date,
  p_to date
)
RETURNS TABLE (
  hold_date date,
  capacity integer,
  held integer,
  remaining integer,
  is_blocked boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    d::date AS hold_date,
    LEAST(v.daily_visitor_capacity, COALESCE(ovr.remaining_capacity, v.daily_visitor_capacity)) AS capacity,
    COALESCE(agg.held, 0)::integer AS held,
    CASE
      WHEN v.daily_visitor_capacity IS NULL THEN NULL
      ELSE GREATEST(
        LEAST(v.daily_visitor_capacity, COALESCE(ovr.remaining_capacity, v.daily_visitor_capacity))
        - COALESCE(agg.held, 0), 0)
    END AS remaining,
    COALESCE(blk.blocked, false) AS is_blocked
  FROM public.villages v
  CROSS JOIN LATERAL generate_series(p_from, p_to - interval '1 day', interval '1 day') AS d
  LEFT JOIN LATERAL (
    SELECT SUM(h.seats) AS held
      FROM public.booking_capacity_holds h
     WHERE h.village_id = v.id AND h.hold_date = d::date
  ) agg ON true
  LEFT JOIN LATERAL (
    SELECT ab.remaining_capacity
      FROM public.availability_blocks ab
     WHERE ab.entity_type = 'village' AND ab.entity_id = v.id AND ab.block_date = d::date
     LIMIT 1
  ) ovr ON true
  LEFT JOIN LATERAL (
    SELECT true AS blocked
      FROM public.availability_blocks ab
     WHERE ab.entity_type = 'village' AND ab.entity_id = v.id AND ab.block_date = d::date AND ab.is_blocked
     LIMIT 1
  ) blk ON true
  WHERE v.id = p_village_id
    AND v.deleted_at IS NULL
  ORDER BY d;
$$;

GRANT EXECUTE ON FUNCTION public.village_capacity_snapshot(uuid, date, date) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- End of migration 202612140002
-- ----------------------------------------------------------------------------
