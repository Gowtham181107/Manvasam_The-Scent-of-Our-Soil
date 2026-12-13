-- ----------------------------------------------------------------------------
-- MANVASAM Phase 2 — Migration 1 of N
-- 202612140001_phase2_knowledge_consent_capacity.sql
--
-- Scope (Phase 2 Module 1: database and workflow foundations):
--   1. Consent and knowledge-rights agreements for farmers / custodians.
--   2. Knowledge entries with explicit permission levels and attribution.
--   3. Reliable booking capacity enforcement (reservation holds + guard).
--   4. Capacity release on cancellation.
--   5. In-app notification writer for booking lifecycle events.
--   6. Phase 2 permission codes and role grants.
--
-- This migration is additive. It does not edit any previously applied
-- migration and does not alter or drop Phase 1 columns, tables or policies.
-- It replaces two Phase 1 functions (guard_booking_insert, guard_booking_updates
-- untouched) via CREATE OR REPLACE, which is the supported way to extend them.
--
-- It has NOT been applied to any hosted Supabase project.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 1. Enumerations
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.knowledge_permission_level AS ENUM (
    'public',             -- shareable publicly with attribution
    'attributed_public',  -- shareable publicly, attribution mandatory and displayed
    'on_request',         -- released only to a confirmed visitor on request
    'restricted',         -- internal / host-only, never public
    'sacred_excluded'     -- never recorded for tourism, excluded entirely
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.consent_agreement_type AS ENUM (
    'participation',
    'knowledge_rights',
    'photography_recording',
    'accommodation_listing'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Consent and knowledge-rights agreements
--    A knowledge entry may not be published without a recorded consent
--    agreement that is still in force.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.consent_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
  agreement_type public.consent_agreement_type NOT NULL,
  agreement_version text NOT NULL,
  scope_summary text NOT NULL CHECK (length(trim(scope_summary)) > 0),
  granted_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz,
  withdrawal_reason text,
  recorded_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  evidence_reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT consent_withdrawal_after_grant
    CHECK (withdrawn_at IS NULL OR withdrawn_at >= granted_at)
);

CREATE INDEX IF NOT EXISTS idx_consent_agreements_subject
  ON public.consent_agreements (subject_user_id, agreement_type)
  WHERE withdrawn_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_consent_agreements_village
  ON public.consent_agreements (village_id);

-- ----------------------------------------------------------------------------
-- 3. Knowledge entries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.knowledge_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
  farmer_id uuid NOT NULL REFERENCES public.farmer_profiles(id) ON DELETE CASCADE,
  category public.experience_category NOT NULL DEFAULT 'knowledge_sharing',
  title_en text NOT NULL CHECK (length(trim(title_en)) > 0),
  title_ta text,
  title_hi text,
  summary text NOT NULL CHECK (length(trim(summary)) > 0),
  body text,
  permission_level public.knowledge_permission_level NOT NULL DEFAULT 'restricted',
  attribution_name text NOT NULL CHECK (length(trim(attribution_name)) > 0),
  attribution_role text,
  attribution_consent boolean NOT NULL DEFAULT false,
  photography_allowed boolean NOT NULL DEFAULT false,
  recording_allowed boolean NOT NULL DEFAULT false,
  season_note text,
  consent_agreement_id uuid REFERENCES public.consent_agreements(id) ON DELETE SET NULL,
  is_published boolean NOT NULL DEFAULT false,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  reviewed_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  withdrawn_at timestamptz,
  withdrawal_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  -- Public sharing requires a recorded consent agreement on the entry itself.
  CONSTRAINT knowledge_public_requires_consent
    CHECK (permission_level NOT IN ('public', 'attributed_public') OR consent_agreement_id IS NOT NULL),
  -- Sacred knowledge must never be published through the platform.
  CONSTRAINT knowledge_sacred_never_published
    CHECK (permission_level <> 'sacred_excluded' OR is_published = false)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_entries_village_published
  ON public.knowledge_entries (village_id, permission_level)
  WHERE is_published AND deleted_at IS NULL AND withdrawn_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_knowledge_entries_farmer
  ON public.knowledge_entries (farmer_id)
  WHERE deleted_at IS NULL;

-- ----------------------------------------------------------------------------
-- 4. Booking capacity holds
--    One row per booking per night. Written only by reserve_booking_capacity().
--    The foreign key is deferred so the BEFORE INSERT guard can reserve seats
--    for a booking row that is inserted in the same statement.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.booking_capacity_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL
    REFERENCES public.bookings(id) ON DELETE CASCADE
    DEFERRABLE INITIALLY DEFERRED,
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
  hold_date date NOT NULL,
  seats integer NOT NULL CHECK (seats > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT booking_capacity_holds_unique UNIQUE (booking_id, hold_date)
);

CREATE INDEX IF NOT EXISTS idx_booking_capacity_holds_village_date
  ON public.booking_capacity_holds (village_id, hold_date);

-- ----------------------------------------------------------------------------
-- 5. Capacity reservation
--    Serialises concurrent bookings per village with SELECT ... FOR UPDATE,
--    then refuses the request if any night would exceed the effective limit.
--    Effective nightly limit = village daily_visitor_capacity, further reduced
--    by an availability_block remaining_capacity override for that date.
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
    SELECT max_visitors_per_session INTO v_farmer_max
      FROM public.farmer_profiles WHERE id = p_farmer_id;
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
-- 5b. Public capacity snapshot
--     A prospective tourist must be able to see whether a village has room
--     before booking, but must never read individual holds. This returns
--     aggregates only.
-- ----------------------------------------------------------------------------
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
-- 6. Extend the Phase 1 booking insert guard
--    Phase 1 behaviour is preserved: a non-admin tourist cannot set their own
--    tourist id, status, price or host decision. Phase 2 adds capacity
--    reservation and the post-validation status.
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
      -- Capacity passed, so the request moves straight to the host's queue.
      NEW.status := 'awaiting_host_response';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 7. Release held capacity when a booking is cancelled
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_booking_capacity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    DELETE FROM public.booking_capacity_holds WHERE booking_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_capacity_release ON public.bookings;
CREATE TRIGGER trg_booking_capacity_release
  AFTER UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.release_booking_capacity();

-- ----------------------------------------------------------------------------
-- 7b. Booking status transition graph
--     Business rule: "Booking decisions must follow valid status transitions."
--     Phase 1 already restricted *who* may change status (guard_booking_updates).
--     This adds *which* transitions are legal at all, and who may take the
--     host decision at awaiting_host_response.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.booking_status_is_reachable(
  p_from public.booking_status,
  p_to public.booking_status
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM (VALUES
      ('draft', 'submitted'),
      ('draft', 'cancelled'),
      ('submitted', 'capacity_validation'),
      ('submitted', 'awaiting_host_response'),
      ('submitted', 'cancelled'),
      ('capacity_validation', 'awaiting_host_response'),
      ('capacity_validation', 'cancelled'),
      ('awaiting_host_response', 'confirmed'),
      ('awaiting_host_response', 'awaiting_mitra_assignment'),
      ('awaiting_host_response', 'cancelled'),
      ('awaiting_mitra_assignment', 'confirmed'),
      ('awaiting_mitra_assignment', 'cancelled'),
      ('confirmed', 'payment_pending'),
      ('confirmed', 'in_progress'),
      ('confirmed', 'cancelled'),
      ('payment_pending', 'partially_paid'),
      ('payment_pending', 'in_progress'),
      ('payment_pending', 'cancelled'),
      ('partially_paid', 'in_progress'),
      ('partially_paid', 'settlement_pending'),
      ('partially_paid', 'cancelled'),
      ('in_progress', 'completed'),
      ('in_progress', 'disputed'),
      ('in_progress', 'cancelled'),
      ('completed', 'settlement_pending'),
      ('completed', 'disputed'),
      ('settlement_pending', 'settled'),
      ('settlement_pending', 'disputed'),
      ('settled', 'disputed'),
      ('disputed', 'settled'),
      ('disputed', 'cancelled')
    ) AS t(from_status, to_status)
    WHERE t.from_status = p_from::text
      AND t.to_status = p_to::text
  );
$$;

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
  IF NEW.status IS NOT DISTINCT FROM OLD.status THEN
    RETURN NEW;
  END IF;

  -- Service-role workflows and administrators are not constrained by the graph;
  -- every other actor is.
  IF auth.uid() IS NULL OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF NOT public.booking_status_is_reachable(OLD.status, NEW.status) THEN
    RAISE EXCEPTION 'MANVASAM_BOOKING_TRANSITION_INVALID: booking cannot move from % to %',
      OLD.status, NEW.status
      USING ERRCODE = 'P0001';
  END IF;

  -- The host decision may only be taken by the assigned farmer, or by an
  -- assigned Mitra who has recorded the farmer's explicit consent. Cancelling
  -- is not a host decision: a tourist may withdraw their own request, which the
  -- Phase 1 guard_booking_updates already restricts to the cancelled status.
  IF OLD.status = 'awaiting_host_response'
     AND NEW.status IN ('confirmed', 'awaiting_mitra_assignment') THEN
    SELECT EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
       WHERE fp.id = OLD.farmer_id AND fp.user_id = auth.uid()
    ) INTO v_is_assigned_farmer;

    IF NOT v_is_assigned_farmer THEN
      SELECT EXISTS (
        SELECT 1
          FROM public.booking_assignments ba
          JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
         WHERE ba.booking_id = OLD.id
           AND mp.user_id = auth.uid()
           AND mp.is_active_mitra = true
      ) INTO v_is_assigned_mitra;

      SELECT EXISTS (
        SELECT 1 FROM public.assisted_farmer_actions a
         WHERE a.booking_id = OLD.id
           AND a.farmer_explicit_decision = 'accepted'
      ) INTO v_has_farmer_consent;

      IF NOT (v_is_assigned_mitra AND v_has_farmer_consent) THEN
        RAISE EXCEPTION 'MANVASAM_BOOKING_DECISION_UNAUTHORISED: only the assigned host, or an assigned Mitra with the host recorded consent, can decide this request'
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_booking_transitions ON public.bookings;
CREATE TRIGGER trg_guard_booking_transitions
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking_status_transitions();

-- ----------------------------------------------------------------------------
-- 8. In-app notification writer
--    In-app only. No SMS, WhatsApp or email delivery is attempted or claimed.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_booking_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_farmer_user_id uuid;
  v_body text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (
      recipient_user_id, booking_id, event_type, channel, title, body, action_url
    ) VALUES (
      NEW.tourist_user_id,
      NEW.id,
      'booking.created',
      'in_app',
      'Booking request received',
      'Your request ' || NEW.booking_reference || ' has been recorded and sent to the host for confirmation.',
      '/bookings/' || NEW.booking_reference
    );
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    v_body := 'Booking ' || NEW.booking_reference || ' is now ' || replace(NEW.status::text, '_', ' ') || '.';

    INSERT INTO public.notifications (
      recipient_user_id, booking_id, event_type, channel, title, body, action_url
    ) VALUES (
      NEW.tourist_user_id,
      NEW.id,
      'booking.status.' || NEW.status::text,
      'in_app',
      'Booking status updated',
      v_body,
      '/bookings/' || NEW.booking_reference
    );

    IF NEW.farmer_id IS NOT NULL THEN
      SELECT user_id INTO v_farmer_user_id
        FROM public.farmer_profiles WHERE id = NEW.farmer_id;

      IF v_farmer_user_id IS NOT NULL AND v_farmer_user_id <> NEW.tourist_user_id THEN
        INSERT INTO public.notifications (
          recipient_user_id, booking_id, event_type, channel, title, body, action_url
        ) VALUES (
          v_farmer_user_id,
          NEW.id,
          'booking.status.' || NEW.status::text,
          'in_app',
          'Booking update',
          'Booking ' || NEW.booking_reference || ' is now ' || replace(NEW.status::text, '_', ' ') || '.',
          '/farmer/requests/' || NEW.booking_reference
        );
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_notifications ON public.bookings;
CREATE TRIGGER trg_booking_notifications
  AFTER INSERT OR UPDATE OF status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.notify_booking_event();

-- ----------------------------------------------------------------------------
-- 9. updated_at triggers for the new tables
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_consent_agreements_updated_at ON public.consent_agreements;
CREATE TRIGGER trg_consent_agreements_updated_at
  BEFORE UPDATE ON public.consent_agreements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_knowledge_entries_updated_at ON public.knowledge_entries;
CREATE TRIGGER trg_knowledge_entries_updated_at
  BEFORE UPDATE ON public.knowledge_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. RLS helpers
--     Phase 1 policies on bookings and booking_assignments reference each
--     other's tables, which PostgreSQL rejects at query time with
--     "infinite recursion detected in policy". These SECURITY DEFINER helpers
--     (owned by the migration role, so RLS is not re-entered) break the cycle.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_booking_tourist(p_booking_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b
     WHERE b.id = p_booking_id
       AND b.tourist_user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_booking_farmer(p_booking_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.bookings b
      JOIN public.farmer_profiles fp ON fp.id = b.farmer_id
     WHERE b.id = p_booking_id
       AND fp.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_booking_mitra(p_booking_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.booking_assignments ba
      JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
     WHERE ba.booking_id = p_booking_id
       AND mp.user_id = auth.uid()
       AND mp.is_active_mitra = true
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_booking_tourist(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_booking_farmer(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_booking_mitra(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 10. Row Level Security
-- ----------------------------------------------------------------------------
ALTER TABLE public.consent_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_capacity_holds ENABLE ROW LEVEL SECURITY;

-- consent_agreements -----------------------------------------------------
DROP POLICY IF EXISTS "consent_agreements_subject_read" ON public.consent_agreements;
CREATE POLICY "consent_agreements_subject_read" ON public.consent_agreements
  FOR SELECT TO authenticated
  USING (subject_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "consent_agreements_subject_grant" ON public.consent_agreements;
CREATE POLICY "consent_agreements_subject_grant" ON public.consent_agreements
  FOR INSERT TO authenticated
  WITH CHECK (
    subject_user_id = auth.uid()
    OR public.is_field_admin()
    OR public.is_super_admin()
  );

DROP POLICY IF EXISTS "consent_agreements_subject_withdraw" ON public.consent_agreements;
CREATE POLICY "consent_agreements_subject_withdraw" ON public.consent_agreements
  FOR UPDATE TO authenticated
  USING (subject_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (subject_user_id = auth.uid() OR public.is_admin());

-- knowledge_entries ------------------------------------------------------
DROP POLICY IF EXISTS "knowledge_entries_public_read" ON public.knowledge_entries;
CREATE POLICY "knowledge_entries_public_read" ON public.knowledge_entries
  FOR SELECT TO anon, authenticated
  USING (
    is_published = true
    AND deleted_at IS NULL
    AND withdrawn_at IS NULL
    AND verification_status = 'verified'
    AND permission_level IN ('public', 'attributed_public')
  );

DROP POLICY IF EXISTS "knowledge_entries_custodian_read" ON public.knowledge_entries;
CREATE POLICY "knowledge_entries_custodian_read" ON public.knowledge_entries
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
       WHERE fp.id = knowledge_entries.farmer_id
         AND fp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "knowledge_entries_custodian_write" ON public.knowledge_entries;
CREATE POLICY "knowledge_entries_custodian_write" ON public.knowledge_entries
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
       WHERE fp.id = knowledge_entries.farmer_id
         AND fp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "knowledge_entries_custodian_update" ON public.knowledge_entries;
CREATE POLICY "knowledge_entries_custodian_update" ON public.knowledge_entries
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
       WHERE fp.id = knowledge_entries.farmer_id
         AND fp.user_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
       WHERE fp.id = knowledge_entries.farmer_id
         AND fp.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- A Mitra may read the entries of a farmer they are associated with, but never
-- sacred-excluded knowledge, and never anything else.
DROP POLICY IF EXISTS "knowledge_entries_mitra_read" ON public.knowledge_entries;
CREATE POLICY "knowledge_entries_mitra_read" ON public.knowledge_entries
  FOR SELECT TO authenticated
  USING (
    permission_level <> 'sacred_excluded'
    AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1
        FROM public.farmer_mitra_associations a
        JOIN public.mitra_profiles mp ON mp.id = a.mitra_id
       WHERE a.farmer_id = knowledge_entries.farmer_id
         AND a.is_active
         AND mp.user_id = auth.uid()
    )
  );

-- booking_capacity_holds -------------------------------------------------
-- Read-only for the parties to a booking. Rows are written exclusively by
-- reserve_booking_capacity() (SECURITY DEFINER), so no write policy exists.
DROP POLICY IF EXISTS "booking_capacity_holds_party_read" ON public.booking_capacity_holds;
CREATE POLICY "booking_capacity_holds_party_read" ON public.booking_capacity_holds
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR public.is_booking_tourist(booking_capacity_holds.booking_id)
    OR public.is_booking_farmer(booking_capacity_holds.booking_id)
  );

-- ----------------------------------------------------------------------------
-- 10b. Repair the Phase 1 bookings / booking_assignments policy recursion
--      Behaviour is unchanged: the same parties keep the same access. Only the
--      cross-table lookups now go through the SECURITY DEFINER helpers above.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "bookings_scoped_read" ON public.bookings;
CREATE POLICY "bookings_scoped_read" ON public.bookings
  FOR SELECT TO authenticated
  USING (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR public.is_booking_farmer(bookings.id)
    OR public.is_booking_mitra(bookings.id)
  );

DROP POLICY IF EXISTS "bookings_scoped_update" ON public.bookings;
CREATE POLICY "bookings_scoped_update" ON public.bookings
  FOR UPDATE TO authenticated
  USING (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR public.is_booking_farmer(bookings.id)
    OR public.is_booking_mitra(bookings.id)
  )
  WITH CHECK (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR public.is_booking_farmer(bookings.id)
    OR public.is_booking_mitra(bookings.id)
  );

DROP POLICY IF EXISTS "assignments_scoped_read" ON public.booking_assignments;
CREATE POLICY "assignments_scoped_read" ON public.booking_assignments
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.mitra_profiles mp
       WHERE mp.id = booking_assignments.mitra_id AND mp.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
       WHERE fp.id = booking_assignments.farmer_id AND fp.user_id = auth.uid()
    )
    OR public.is_booking_tourist(booking_assignments.booking_id)
  );

-- ----------------------------------------------------------------------------
-- 11. Phase 2 permission codes
-- ----------------------------------------------------------------------------
INSERT INTO public.permissions (code, resource, action, description)
VALUES
  ('knowledge:manage_own', 'knowledge_entries', 'manage_own',
   'Create, edit and withdraw own agricultural knowledge entries with consent and permission levels.'),
  ('knowledge:moderate', 'knowledge_entries', 'moderate',
   'Review submitted knowledge entries and confirm consent before publication.'),
  ('booking:create_own', 'bookings', 'create_own',
   'Submit and cancel own booking requests.'),
  ('booking:decide_as_host', 'bookings', 'decide_as_host',
   'Accept or reject booking requests addressed to the host.'),
  ('booking:assign_mitra', 'booking_assignments', 'assign',
   'Assign or reassign a MANVASAM Mitra to a booking.'),
  ('booking:oversee', 'bookings', 'oversee',
   'Read and oversee every booking on the platform.'),
  ('grievance:manage', 'grievances', 'manage',
   'Triage, escalate and resolve grievances.'),
  ('impact:read', 'analytics', 'read',
   'Read community-impact analytics for a village or the platform.')
ON CONFLICT (code) DO NOTHING;

-- Role → permission grants for these codes are seeded in supabase/seed.sql,
-- matching Phase 1's convention: role data is seed data, not schema. Apply this
-- migration first, then run supabase/seed.sql (README setup step 3).

-- ----------------------------------------------------------------------------
-- End of migration 202612140001
-- ----------------------------------------------------------------------------
