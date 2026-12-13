-- ============================================================================
-- MANVASAM (மண் வாசம்) - Security, RBAC & RLS Remediation Migration
-- Addresses Phase 1 & Phase 2 schema/RLS/trigger gaps idempotently:
--   1. Prevent field_admin privilege escalation & email/deleted_at tampering on user_profiles
--   2. Guard Phase 2 catalog tables (experiences, accommodations, food_offerings)
--   3. Fix bookings RLS table qualification bug (`ba.booking_id = bookings.id`)
--      and enforce booking insert/update state & financial immutability triggers
--   4. Fix booking_assignments Mitra update policy + immutability trigger
--   5. Restrict direct client writes on payments and notifications
--   6. Scope availability_blocks, assisted_farmer_actions, and reviews writes
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Harden Phase 1 user_profiles update guard
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_user_profile_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.primary_role IS DISTINCT FROM OLD.primary_role THEN
      RAISE EXCEPTION 'Unauthorized attempt to modify primary_role';
    END IF;
    IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
      RAISE EXCEPTION 'Unauthorized attempt to modify account_status';
    END IF;
    IF NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Unauthorized attempt to modify email';
    END IF;
    IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      RAISE EXCEPTION 'Unauthorized attempt to modify deleted_at';
    END IF;
  ELSIF auth.uid() IS NOT NULL AND NOT public.is_super_admin() THEN
    IF NEW.primary_role IS DISTINCT FROM OLD.primary_role
       AND NEW.primary_role IN ('field_admin', 'super_admin') THEN
      RAISE EXCEPTION 'Only Platform Super Administrators can assign administrative roles';
    END IF;
    IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
      RAISE EXCEPTION 'Only Platform Super Administrators can soft-delete user profiles';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Guard Phase 2 catalog verification, pricing & activation fields
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_catalog_verification_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.verification_status := 'pending_verification';
      NEW.is_price_verified := false;
      NEW.is_active := false;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
        RAISE EXCEPTION 'Only authorised administrators can change verification_status';
      END IF;
      IF NEW.is_price_verified IS DISTINCT FROM OLD.is_price_verified THEN
        RAISE EXCEPTION 'Only authorised administrators can verify catalog pricing';
      END IF;
      IF NEW.is_active = true AND OLD.verification_status <> 'verified' THEN
        RAISE EXCEPTION 'Catalog items must be verified by an administrator before activation';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_experiences_verification ON public.village_experiences;
CREATE TRIGGER trg_guard_experiences_verification
  BEFORE INSERT OR UPDATE ON public.village_experiences
  FOR EACH ROW EXECUTE FUNCTION public.guard_catalog_verification_fields();

DROP TRIGGER IF EXISTS trg_guard_accommodations_verification ON public.accommodations;
CREATE TRIGGER trg_guard_accommodations_verification
  BEFORE INSERT OR UPDATE ON public.accommodations
  FOR EACH ROW EXECUTE FUNCTION public.guard_catalog_verification_fields();

DROP TRIGGER IF EXISTS trg_guard_food_verification ON public.food_offerings;
CREATE TRIGGER trg_guard_food_verification
  BEFORE INSERT OR UPDATE ON public.food_offerings
  FOR EACH ROW EXECUTE FUNCTION public.guard_catalog_verification_fields();

-- ----------------------------------------------------------------------------
-- 3. Fix bookings RLS table qualification & enforce booking state/financial guards
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "bookings_scoped_read" ON public.bookings;
CREATE POLICY "bookings_scoped_read" ON public.bookings
  FOR SELECT TO authenticated
  USING (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
      WHERE fp.id = bookings.farmer_id AND fp.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.booking_assignments ba
      JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
      WHERE ba.booking_id = bookings.id AND mp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "bookings_scoped_update" ON public.bookings;
CREATE POLICY "bookings_scoped_update" ON public.bookings
  FOR UPDATE TO authenticated
  USING (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
      WHERE fp.id = bookings.farmer_id AND fp.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.booking_assignments ba
      JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
      WHERE ba.booking_id = bookings.id AND mp.user_id = auth.uid()
    )
  )
  WITH CHECK (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
      WHERE fp.id = bookings.farmer_id AND fp.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.booking_assignments ba
      JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
      WHERE ba.booking_id = bookings.id AND mp.user_id = auth.uid()
    )
  );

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
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_booking_insert ON public.bookings;
CREATE TRIGGER trg_guard_booking_insert
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking_insert();

CREATE OR REPLACE FUNCTION public.guard_booking_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  is_assigned_farmer boolean;
  is_assigned_mitra boolean;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    -- Immutable identity and server/admin-computed financial columns
    IF NEW.booking_reference IS DISTINCT FROM OLD.booking_reference
       OR NEW.tourist_user_id IS DISTINCT FROM OLD.tourist_user_id
       OR NEW.village_id IS DISTINCT FROM OLD.village_id
       OR NEW.quotation_status IS DISTINCT FROM OLD.quotation_status
       OR NEW.total_amount_inr IS DISTINCT FROM OLD.total_amount_inr
       OR NEW.farmer_allocation_inr IS DISTINCT FROM OLD.farmer_allocation_inr
       OR NEW.accommodation_allocation_inr IS DISTINCT FROM OLD.accommodation_allocation_inr
       OR NEW.mitra_allocation_inr IS DISTINCT FROM OLD.mitra_allocation_inr
       OR NEW.transport_allocation_inr IS DISTINCT FROM OLD.transport_allocation_inr
       OR NEW.meal_allocation_inr IS DISTINCT FROM OLD.meal_allocation_inr
       OR NEW.platform_fee_inr IS DISTINCT FROM OLD.platform_fee_inr THEN
      RAISE EXCEPTION 'Only authorised administrators or server workflows can modify booking allocations or identity fields';
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
      WHERE fp.id = OLD.farmer_id AND fp.user_id = auth.uid()
    ) INTO is_assigned_farmer;

    SELECT EXISTS (
      SELECT 1
      FROM public.booking_assignments ba
      JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
      WHERE ba.booking_id = OLD.id
        AND mp.user_id = auth.uid()
        AND mp.is_active_mitra = true
    ) INTO is_assigned_mitra;

    IF NOT is_assigned_farmer AND NOT is_assigned_mitra THEN
      -- Tourist update scope: may only cancel or edit pre-confirmation preferences
      IF NEW.host_decision IS DISTINCT FROM OLD.host_decision
         OR NEW.host_decided_at IS DISTINCT FROM OLD.host_decided_at
         OR NEW.host_decision_by_user_id IS DISTINCT FROM OLD.host_decision_by_user_id
         OR NEW.host_decision_mode IS DISTINCT FROM OLD.host_decision_mode
         OR NEW.host_confirmation_channel IS DISTINCT FROM OLD.host_confirmation_channel
         OR NEW.host_decision_note IS DISTINCT FROM OLD.host_decision_note THEN
        RAISE EXCEPTION 'Tourists cannot modify host decision fields';
      END IF;

      IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelled' THEN
        RAISE EXCEPTION 'Tourists can only transition booking status to cancelled';
      END IF;
    ELSE
      -- Assigned farmer or Mitra cannot self-settle bookings
      IF NEW.status IS DISTINCT FROM OLD.status
         AND NEW.status IN ('payment_pending', 'partially_paid', 'settlement_pending', 'settled') THEN
        RAISE EXCEPTION 'Financial settlement statuses require administrator or server verification';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_booking_updates ON public.bookings;
CREATE TRIGGER trg_guard_booking_updates
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking_updates();

-- ----------------------------------------------------------------------------
-- 4. Fix booking_assignments Mitra update policy + immutability guard
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "assignments_mitra_or_admin_write" ON public.booking_assignments;

CREATE POLICY "assignments_admin_insert" ON public.booking_assignments
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "assignments_admin_delete" ON public.booking_assignments
  FOR DELETE TO authenticated
  USING (public.is_admin());

CREATE POLICY "assignments_mitra_or_admin_update" ON public.booking_assignments
  FOR UPDATE TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.mitra_profiles mp
      WHERE mp.id = booking_assignments.mitra_id
        AND mp.user_id = auth.uid()
        AND mp.is_active_mitra = true
    )
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.mitra_profiles mp
      WHERE mp.id = booking_assignments.mitra_id
        AND mp.user_id = auth.uid()
        AND mp.is_active_mitra = true
    )
  );

CREATE OR REPLACE FUNCTION public.guard_assignment_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.booking_id IS DISTINCT FROM OLD.booking_id
       OR NEW.mitra_id IS DISTINCT FROM OLD.mitra_id
       OR NEW.farmer_id IS DISTINCT FROM OLD.farmer_id
       OR NEW.assignment_type IS DISTINCT FROM OLD.assignment_type
       OR NEW.assigned_by IS DISTINCT FROM OLD.assigned_by THEN
      RAISE EXCEPTION 'Only authorised administrators can reassign booking_assignments';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_assignment_updates ON public.booking_assignments;
CREATE TRIGGER trg_guard_assignment_updates
  BEFORE UPDATE ON public.booking_assignments
  FOR EACH ROW EXECUTE FUNCTION public.guard_assignment_updates();

-- ----------------------------------------------------------------------------
-- 5. Restrict direct client writes on payments & notifications
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "payments_scoped_insert_update" ON public.payments;
CREATE POLICY "payments_admin_write" ON public.payments
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "notifications_system_insert" ON public.notifications;
CREATE POLICY "notifications_admin_insert" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Scope availability_blocks, assisted_farmer_actions & reviews writes
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "availability_owner_or_admin_write" ON public.availability_blocks;
CREATE POLICY "availability_owner_or_admin_write" ON public.availability_blocks
  FOR ALL TO authenticated
  USING (
    public.is_admin()
    OR (
      created_by = auth.uid()
      AND (
        (entity_type = 'farmer' AND EXISTS (
          SELECT 1 FROM public.farmer_profiles fp
          WHERE fp.id = entity_id AND fp.user_id = auth.uid()
        ))
        OR (entity_type = 'experience' AND EXISTS (
          SELECT 1
          FROM public.village_experiences ve
          JOIN public.farmer_profiles fp ON fp.id = ve.farmer_id
          WHERE ve.id = entity_id AND fp.user_id = auth.uid()
        ))
        OR (entity_type = 'accommodation' AND EXISTS (
          SELECT 1
          FROM public.accommodations a
          JOIN public.host_profiles hp ON hp.id = a.host_id
          WHERE a.id = entity_id AND hp.user_id = auth.uid()
        ))
        OR (entity_type = 'mitra' AND EXISTS (
          SELECT 1 FROM public.mitra_profiles mp
          WHERE mp.id = entity_id AND mp.user_id = auth.uid()
        ))
      )
    )
  )
  WITH CHECK (
    public.is_admin()
    OR (
      created_by = auth.uid()
      AND (
        (entity_type = 'farmer' AND EXISTS (
          SELECT 1 FROM public.farmer_profiles fp
          WHERE fp.id = entity_id AND fp.user_id = auth.uid()
        ))
        OR (entity_type = 'experience' AND EXISTS (
          SELECT 1
          FROM public.village_experiences ve
          JOIN public.farmer_profiles fp ON fp.id = ve.farmer_id
          WHERE ve.id = entity_id AND fp.user_id = auth.uid()
        ))
        OR (entity_type = 'accommodation' AND EXISTS (
          SELECT 1
          FROM public.accommodations a
          JOIN public.host_profiles hp ON hp.id = a.host_id
          WHERE a.id = entity_id AND hp.user_id = auth.uid()
        ))
        OR (entity_type = 'mitra' AND EXISTS (
          SELECT 1 FROM public.mitra_profiles mp
          WHERE mp.id = entity_id AND mp.user_id = auth.uid()
        ))
      )
    )
  );

DROP POLICY IF EXISTS "assisted_actions_mitra_insert" ON public.assisted_farmer_actions;
CREATE POLICY "assisted_actions_mitra_insert" ON public.assisted_farmer_actions
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      mitra_user_id = auth.uid()
      AND EXISTS (
        SELECT 1 FROM public.mitra_profiles mp
        WHERE mp.id = assisted_farmer_actions.mitra_profile_id
          AND mp.user_id = auth.uid()
          AND mp.is_active_mitra = true
      )
      AND (
        EXISTS (
          SELECT 1 FROM public.farmer_mitra_associations fma
          WHERE fma.mitra_id = assisted_farmer_actions.mitra_profile_id
            AND fma.farmer_id = assisted_farmer_actions.farmer_profile_id
            AND fma.is_active = true
        )
        OR (
          assisted_farmer_actions.booking_id IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM public.booking_assignments ba
            WHERE ba.booking_id = assisted_farmer_actions.booking_id
              AND ba.mitra_id = assisted_farmer_actions.mitra_profile_id
          )
        )
      )
    )
  );

DROP POLICY IF EXISTS "reviews_tourist_insert" ON public.reviews;
CREATE POLICY "reviews_tourist_insert" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR (
      tourist_user_id = auth.uid()
      AND EXISTS (
        SELECT 1 FROM public.bookings b
        WHERE b.id = reviews.booking_id
          AND b.tourist_user_id = auth.uid()
          AND b.village_id = reviews.village_id
          AND b.status IN ('completed', 'settlement_pending', 'settled')
      )
    )
  );
