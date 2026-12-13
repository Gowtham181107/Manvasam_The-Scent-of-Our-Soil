-- ----------------------------------------------------------------------------
-- MANVASAM Phase 2 — Migration 3
-- 202612140003_phase2_availability_privacy.sql
--
-- Found while testing Module 2: the Phase 1 policy "availability_read" is
--     FOR SELECT USING (true)
-- which makes every row of availability_blocks world-readable — including the
-- free-text `reason` column that a custodian now fills from the farmer portal
-- ("family function", "hospital visit", "harvest week"). That is custodian
-- personal information exposed to anonymous callers.
--
-- The public availability signal does not need this table: it is served by
-- public.village_capacity_snapshot(), which returns aggregate seat counts and a
-- blocked flag for village-level closures only.
--
-- Additive: no column, table or other policy is touched.
-- It has NOT been applied to any hosted Supabase project.
-- ----------------------------------------------------------------------------

DROP POLICY IF EXISTS "availability_read" ON public.availability_blocks;

DROP POLICY IF EXISTS "availability_owner_read" ON public.availability_blocks;
CREATE POLICY "availability_owner_read" ON public.availability_blocks
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
       WHERE fp.id = availability_blocks.entity_id
         AND fp.user_id = auth.uid()
    )
    OR (
      entity_type = 'farmer'
      AND EXISTS (
        SELECT 1
          FROM public.farmer_mitra_associations a
          JOIN public.mitra_profiles mp ON mp.id = a.mitra_id
         WHERE a.farmer_id = availability_blocks.entity_id
           AND a.is_active
           AND mp.user_id = auth.uid()
      )
    )
  );

-- ----------------------------------------------------------------------------
-- End of migration 202612140003
-- ----------------------------------------------------------------------------
