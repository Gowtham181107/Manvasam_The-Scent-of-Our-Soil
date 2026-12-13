-- ----------------------------------------------------------------------------
-- MANVASAM Phase 2 — Migration 4
-- 202612140004_phase2_tourist_visibility.sql
--
-- Module 3 makes village catalogues and booking requests tourist-facing. The
-- integration check found three Phase 1 defects that would have shipped with it.
--
-- 1. Unverified offerings were publicly visible. The Phase 1 read policies for
--    village_experiences, accommodations, food_offerings and micro_circuits
--    gated only on is_active/deleted_at, never on verification_status. Because
--    the farmer portal activates a submission immediately, a pending experience
--    would have appeared to tourists as a real listing. Public read now
--    requires verification_status = 'verified'.
--
-- 2. Verified custodian profiles were fully readable by anonymous callers.
--    "farmer_profiles_verified_public_read" has no TO clause, so it applied to
--    anon and returned every column: user_id, preferred_contact_channel,
--    has_smartphone_access, sensitive_knowledge_restricted, verification_metadata.
--    RLS cannot hide columns, so the public read is replaced by curated views
--    that expose only what a tourist may see.
--
-- 3. The capacity snapshot ignored host constraints. It knew only the village
--    cap and village-level blocks, so a custodian's own block, a paused host or
--    their visitor limit never reached the tourist's pre-flight check and the
--    refusal arrived only after submitting.
--
-- Additive: no table or column is dropped, and no previously applied migration
-- is edited. It has NOT been applied to any hosted Supabase project.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 1. Public catalogue requires verification
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "experiences_public_or_owner_read" ON public.village_experiences;
CREATE POLICY "experiences_public_or_owner_read" ON public.village_experiences
  FOR SELECT USING (
    deleted_at IS NULL
    AND (
      (is_active = true AND verification_status = 'verified')
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.farmer_profiles fp
         WHERE fp.id = village_experiences.farmer_id AND fp.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "accommodations_public_or_owner_read" ON public.accommodations;
CREATE POLICY "accommodations_public_or_owner_read" ON public.accommodations
  FOR SELECT USING (
    deleted_at IS NULL
    AND (
      (is_active = true AND verification_status = 'verified')
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.host_profiles hp
         WHERE hp.id = accommodations.host_id AND hp.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "food_public_or_owner_read" ON public.food_offerings;
CREATE POLICY "food_public_or_owner_read" ON public.food_offerings
  FOR SELECT USING (
    deleted_at IS NULL
    AND (
      (is_active = true AND verification_status = 'verified')
      OR public.is_admin()
      OR host_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "circuits_read" ON public.micro_circuits;
CREATE POLICY "circuits_read" ON public.micro_circuits
  FOR SELECT USING (
    (is_active = true AND verification_status = 'verified') OR public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 2. Curated public custodian profiles
--    Views run with the definer's rights, so they bypass RLS by design. Each one
--    selects only the columns a tourist needs and filters to verified, active,
--    non-withdrawn custodians.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "farmer_profiles_verified_public_read" ON public.farmer_profiles;
DROP POLICY IF EXISTS "host_profiles_verified_public_read" ON public.host_profiles;

CREATE OR REPLACE VIEW public.village_custodian_public AS
SELECT
  fp.id,
  fp.village_id,
  fp.farm_name,
  fp.agricultural_speciality,
  fp.languages_spoken,
  fp.photography_allowed,
  fp.max_visitors_per_session
FROM public.farmer_profiles fp
WHERE fp.verification_status = 'verified'
  AND fp.is_accepting_bookings = true
  AND fp.withdrawn_at IS NULL
  AND fp.deleted_at IS NULL;

CREATE OR REPLACE VIEW public.village_host_public AS
SELECT
  hp.id,
  hp.village_id,
  hp.property_name,
  hp.accommodation_type,
  hp.max_guest_capacity,
  hp.meal_support_available,
  hp.dietary_capabilities,
  hp.accessibility_notes
FROM public.host_profiles hp
WHERE hp.verification_status = 'verified'
  AND hp.is_active_listing = true
  AND hp.deleted_at IS NULL;

GRANT SELECT ON public.village_custodian_public TO anon, authenticated;
GRANT SELECT ON public.village_host_public TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Capacity snapshot now respects the host
--    p_farmer_id is optional: without it the snapshot describes the village, and
--    with it a night the host has blocked, or a host who has paused bookings,
--    is reported as unavailable.
-- ----------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.village_capacity_snapshot(uuid, date, date);

CREATE OR REPLACE FUNCTION public.village_capacity_snapshot(
  p_village_id uuid,
  p_from date,
  p_to date,
  p_farmer_id uuid DEFAULT NULL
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
    (
      COALESCE(blk.blocked, false)
      OR COALESCE(host_block.blocked, false)
      OR COALESCE(host_paused.paused, false)
    ) AS is_blocked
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
     WHERE ab.entity_type = 'village'
       AND ab.entity_id = v.id
       AND ab.block_date = d::date
       AND ab.is_blocked
     LIMIT 1
  ) blk ON true
  LEFT JOIN LATERAL (
    SELECT true AS blocked
      FROM public.availability_blocks ab
     WHERE p_farmer_id IS NOT NULL
       AND ab.entity_type = 'farmer'
       AND ab.entity_id = p_farmer_id
       AND ab.block_date = d::date
       AND ab.is_blocked
     LIMIT 1
  ) host_block ON true
  LEFT JOIN LATERAL (
    SELECT true AS paused
      FROM public.farmer_profiles fp
     WHERE p_farmer_id IS NOT NULL
       AND fp.id = p_farmer_id
       AND fp.is_accepting_bookings = false
     LIMIT 1
  ) host_paused ON true
  WHERE v.id = p_village_id
    AND v.deleted_at IS NULL
  ORDER BY d;
$$;

GRANT EXECUTE ON FUNCTION public.village_capacity_snapshot(uuid, date, date, uuid) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- End of migration 202612140004
-- ----------------------------------------------------------------------------
