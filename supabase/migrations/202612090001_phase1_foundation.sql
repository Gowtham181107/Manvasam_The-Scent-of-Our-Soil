-- ============================================================================
-- MANVASAM (மண் வாசம்) - Phase 1 Foundation Migration
-- Relational Core: Roles, Permissions, Profiles, Villages, Domain Custodians,
-- Anti-Privilege-Escalation Triggers, Audit Logs & Row Level Security (RLS)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Domain Enums
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM (
      'tourist',
      'mitra',
      'farmer',
      'host',
      'field_admin',
      'super_admin'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'account_status') THEN
    CREATE TYPE public.account_status AS ENUM (
      'pending_approval',
      'active',
      'suspended',
      'deactivated'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verification_status') THEN
    CREATE TYPE public.verification_status AS ENUM (
      'pending_verification',
      'under_review',
      'verified',
      'rejected',
      'suspended'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'preferred_language') THEN
    CREATE TYPE public.preferred_language AS ENUM ('en', 'ta', 'hi');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'accommodation_type') THEN
    CREATE TYPE public.accommodation_type AS ENUM (
      'homestay',
      'farm_stay',
      'hotel',
      'guesthouse'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'audit_severity') THEN
    CREATE TYPE public.audit_severity AS ENUM ('info', 'warning', 'critical');
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Shared Timestamp Trigger
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. RBAC Tables: roles, permissions, role_permissions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code public.app_role NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  portal_path text NOT NULL,
  requires_admin_approval boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  resource text NOT NULL,
  action text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

-- ----------------------------------------------------------------------------
-- 4. User Profiles & Role Assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  phone_country_code text NOT NULL DEFAULT '+91',
  phone_number text,
  preferred_language public.preferred_language NOT NULL DEFAULT 'en',
  primary_role public.app_role NOT NULL DEFAULT 'tourist',
  account_status public.account_status NOT NULL DEFAULT 'active',
  consent_accepted_at timestamptz,
  privacy_notice_version text,
  emergency_contact_name text,
  emergency_contact_phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  role_code public.app_role NOT NULL REFERENCES public.roles(code) ON UPDATE CASCADE,
  is_active boolean NOT NULL DEFAULT false,
  granted_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  granted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_code)
);

-- ----------------------------------------------------------------------------
-- 5. Village Registry
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.villages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_code text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_ta text NOT NULL,
  name_hi text NOT NULL,
  district text NOT NULL,
  state text NOT NULL DEFAULT 'Tamil Nadu',
  region_classification text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  tagline_en text NOT NULL,
  tagline_ta text,
  tagline_hi text,
  heritage_summary_en text NOT NULL,
  heritage_summary_ta text,
  heritage_summary_hi text,
  agricultural_uniqueness_en text NOT NULL,
  traditional_crops text[] NOT NULL DEFAULT '{}',
  traditional_crafts text[] NOT NULL DEFAULT '{}',
  supported_languages text[] NOT NULL DEFAULT ARRAY['ta', 'en'],
  visitor_guidelines text[] NOT NULL DEFAULT '{}',
  sustainability_restrictions text[] NOT NULL DEFAULT '{}',
  daily_visitor_capacity integer CHECK (daily_visitor_capacity IS NULL OR daily_visitor_capacity > 0),
  seasonal_availability_note text,
  is_pilot boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT true,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  readiness_notes text,
  verified_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- ----------------------------------------------------------------------------
-- 6. Domain Custodian Profiles: Farmers, Hosts, Mitras
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.farmer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  farm_name text,
  agricultural_speciality text NOT NULL,
  traditional_practices text[] NOT NULL DEFAULT '{}',
  languages_spoken text[] NOT NULL DEFAULT ARRAY['ta'],
  has_smartphone_access boolean NOT NULL DEFAULT true,
  assisted_mode_enabled boolean NOT NULL DEFAULT false,
  preferred_contact_channel text NOT NULL DEFAULT 'phone',
  max_visitors_per_session integer CHECK (max_visitors_per_session IS NULL OR max_visitors_per_session > 0),
  photography_allowed boolean NOT NULL DEFAULT false,
  sensitive_knowledge_restricted boolean NOT NULL DEFAULT true,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  verification_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  verified_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  is_accepting_bookings boolean NOT NULL DEFAULT false,
  withdrawn_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT farmer_must_be_verified_to_book CHECK (
    is_accepting_bookings = false OR verification_status = 'verified'
  )
);

CREATE TABLE IF NOT EXISTS public.host_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  property_name text NOT NULL,
  accommodation_type public.accommodation_type NOT NULL DEFAULT 'homestay',
  max_guest_capacity integer CHECK (max_guest_capacity IS NULL OR max_guest_capacity > 0),
  meal_support_available boolean NOT NULL DEFAULT false,
  dietary_capabilities text[] NOT NULL DEFAULT '{}',
  accessibility_notes text,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  verification_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  verified_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  is_active_listing boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT host_must_be_verified_to_list CHECK (
    is_active_listing = false OR verification_status = 'verified'
  )
);

CREATE TABLE IF NOT EXISTS public.mitra_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  primary_village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  languages_spoken text[] NOT NULL DEFAULT ARRAY['ta', 'en'],
  transport_coordination_capable boolean NOT NULL DEFAULT false,
  emergency_first_aid_trained boolean NOT NULL DEFAULT false,
  availability_status text NOT NULL DEFAULT 'unavailable' CHECK (
    availability_status IN ('available', 'busy', 'unavailable', 'on_leave')
  ),
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  verification_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  approved_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  is_active_mitra boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT mitra_must_be_verified_to_activate CHECK (
    is_active_mitra = false OR verification_status = 'verified'
  )
);

-- ----------------------------------------------------------------------------
-- 7. Immutable Audit Logs
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  actor_role public.app_role,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  severity public.audit_severity NOT NULL DEFAULT 'info',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 8. Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_user_profiles_role_status
  ON public.user_profiles (primary_role, account_status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_roles_user_active
  ON public.user_roles (user_id, is_active);

CREATE INDEX IF NOT EXISTS idx_villages_published_status
  ON public.villages (is_published, verification_status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_farmer_profiles_village_verified
  ON public.farmer_profiles (village_id, verification_status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_host_profiles_village_verified
  ON public.host_profiles (village_id, verification_status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_mitra_profiles_village_active
  ON public.mitra_profiles (primary_village_id, is_active_mitra)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_created
  ON public.audit_logs (actor_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_created
  ON public.audit_logs (entity_type, entity_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. Updated-At Triggers
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_roles_updated_at ON public.roles;
CREATE TRIGGER trg_roles_updated_at
  BEFORE UPDATE ON public.roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_roles_updated_at ON public.user_roles;
CREATE TRIGGER trg_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_villages_updated_at ON public.villages;
CREATE TRIGGER trg_villages_updated_at
  BEFORE UPDATE ON public.villages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_farmer_profiles_updated_at ON public.farmer_profiles;
CREATE TRIGGER trg_farmer_profiles_updated_at
  BEFORE UPDATE ON public.farmer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_host_profiles_updated_at ON public.host_profiles;
CREATE TRIGGER trg_host_profiles_updated_at
  BEFORE UPDATE ON public.host_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_mitra_profiles_updated_at ON public.mitra_profiles;
CREATE TRIGGER trg_mitra_profiles_updated_at
  BEFORE UPDATE ON public.mitra_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. Security Helper Functions (SECURITY DEFINER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(required_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.user_profiles up ON up.id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role_code = required_role
      AND ur.is_active = true
      AND up.account_status = 'active'
      AND up.deleted_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role('super_admin'::public.app_role);
$$;

CREATE OR REPLACE FUNCTION public.is_field_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role('field_admin'::public.app_role);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin() OR public.is_field_admin();
$$;

-- ----------------------------------------------------------------------------
-- 11. Anti-Privilege-Escalation Triggers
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
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_profile_updates ON public.user_profiles;
CREATE TRIGGER trg_guard_user_profile_updates
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_user_profile_updates();

CREATE OR REPLACE FUNCTION public.guard_verification_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.verification_status := 'pending_verification';
      NEW.verified_by := NULL;
      NEW.verified_at := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
         OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
         OR NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
        RAISE EXCEPTION 'Only authorised administrators can change verification status';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_farmer_verification ON public.farmer_profiles;
CREATE TRIGGER trg_guard_farmer_verification
  BEFORE INSERT OR UPDATE ON public.farmer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_fields();

DROP TRIGGER IF EXISTS trg_guard_host_verification ON public.host_profiles;
CREATE TRIGGER trg_guard_host_verification
  BEFORE INSERT OR UPDATE ON public.host_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_verification_fields();

CREATE OR REPLACE FUNCTION public.guard_mitra_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.verification_status := 'pending_verification';
      NEW.approved_by := NULL;
      NEW.approved_at := NULL;
      NEW.is_active_mitra := false;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.verification_status IS DISTINCT FROM OLD.verification_status
         OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
         OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
         OR NEW.is_active_mitra IS DISTINCT FROM OLD.is_active_mitra THEN
        RAISE EXCEPTION 'Only authorised administrators can approve or activate a Mitra';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_mitra_verification ON public.mitra_profiles;
CREATE TRIGGER trg_guard_mitra_verification
  BEFORE INSERT OR UPDATE ON public.mitra_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_mitra_verification();

-- ----------------------------------------------------------------------------
-- 12. Auth Signup Sync Trigger (Fail-Closed Role Provisioning)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  assigned_role public.app_role;
  initial_status public.account_status;
  role_active boolean;
  preferred_lang public.preferred_language;
  raw_lang text;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data->>'intended_role', 'tourist');

  -- Never allow self-signup as field_admin or super_admin
  IF requested_role IN ('tourist', 'mitra', 'farmer', 'host') THEN
    assigned_role := requested_role::public.app_role;
  ELSE
    assigned_role := 'tourist'::public.app_role;
  END IF;

  IF assigned_role = 'tourist' THEN
    initial_status := 'active';
    role_active := true;
  ELSE
    initial_status := 'pending_approval';
    role_active := false;
  END IF;

  raw_lang := COALESCE(NEW.raw_user_meta_data->>'preferred_language', 'en');
  IF raw_lang IN ('en', 'ta', 'hi') THEN
    preferred_lang := raw_lang::public.preferred_language;
  ELSE
    preferred_lang := 'en'::public.preferred_language;
  END IF;

  INSERT INTO public.user_profiles (
    id,
    email,
    full_name,
    phone_country_code,
    phone_number,
    preferred_language,
    primary_role,
    account_status,
    consent_accepted_at,
    privacy_notice_version
  ) VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''), 'MANVASAM Member'),
    COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'phone_country_code'), ''), '+91'),
    NULLIF(TRIM(NEW.raw_user_meta_data->>'phone_number'), ''),
    preferred_lang,
    assigned_role,
    initial_status,
    CASE
      WHEN NEW.raw_user_meta_data->>'consent_accepted_at' IS NOT NULL
      THEN (NEW.raw_user_meta_data->>'consent_accepted_at')::timestamptz
      ELSE now()
    END,
    COALESCE(NEW.raw_user_meta_data->>'privacy_notice_version', '2026-phase1-v1')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (
    user_id,
    role_code,
    is_active,
    granted_at
  ) VALUES (
    NEW.id,
    assigned_role,
    role_active,
    CASE WHEN role_active THEN now() ELSE NULL END
  )
  ON CONFLICT (user_id, role_code) DO NOTHING;

  INSERT INTO public.audit_logs (
    actor_user_id,
    actor_role,
    action,
    entity_type,
    entity_id,
    severity,
    metadata
  ) VALUES (
    NEW.id,
    assigned_role,
    'user.registered',
    'user_profiles',
    NEW.id,
    'info',
    jsonb_build_object('initial_status', initial_status, 'requested_role', requested_role)
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 13. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.villages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.host_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mitra_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- roles, permissions, role_permissions
CREATE POLICY "roles_public_read" ON public.roles
  FOR SELECT USING (true);

CREATE POLICY "roles_super_admin_write" ON public.roles
  FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "permissions_authenticated_read" ON public.permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "permissions_super_admin_write" ON public.permissions
  FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "role_permissions_authenticated_read" ON public.role_permissions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "role_permissions_super_admin_write" ON public.role_permissions
  FOR ALL USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- user_profiles
CREATE POLICY "user_profiles_select_own_or_admin" ON public.user_profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_admin());

CREATE POLICY "user_profiles_update_own_or_admin" ON public.user_profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- user_roles
CREATE POLICY "user_roles_select_own_or_admin" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "user_roles_super_admin_manage" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "user_roles_field_admin_non_admin_manage" ON public.user_roles
  FOR UPDATE TO authenticated
  USING (
    public.is_field_admin()
    AND role_code IN ('tourist', 'mitra', 'farmer', 'host')
  )
  WITH CHECK (
    public.is_field_admin()
    AND role_code IN ('tourist', 'mitra', 'farmer', 'host')
  );

-- villages
CREATE POLICY "villages_public_read" ON public.villages
  FOR SELECT
  USING (is_published = true AND deleted_at IS NULL);

CREATE POLICY "villages_admin_read_all" ON public.villages
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "villages_super_admin_all" ON public.villages
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "villages_field_admin_update" ON public.villages
  FOR UPDATE TO authenticated
  USING (public.is_field_admin())
  WITH CHECK (public.is_field_admin());

-- farmer_profiles
CREATE POLICY "farmer_profiles_owner_or_admin_read" ON public.farmer_profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "farmer_profiles_verified_public_read" ON public.farmer_profiles
  FOR SELECT
  USING (
    verification_status = 'verified'
    AND is_accepting_bookings = true
    AND withdrawn_at IS NULL
    AND deleted_at IS NULL
  );

CREATE POLICY "farmer_profiles_owner_insert" ON public.farmer_profiles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "farmer_profiles_owner_or_admin_update" ON public.farmer_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- host_profiles
CREATE POLICY "host_profiles_owner_or_admin_read" ON public.host_profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "host_profiles_verified_public_read" ON public.host_profiles
  FOR SELECT
  USING (
    verification_status = 'verified'
    AND is_active_listing = true
    AND deleted_at IS NULL
  );

CREATE POLICY "host_profiles_owner_insert" ON public.host_profiles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "host_profiles_owner_or_admin_update" ON public.host_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- mitra_profiles
CREATE POLICY "mitra_profiles_owner_or_admin_read" ON public.mitra_profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "mitra_profiles_owner_insert" ON public.mitra_profiles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "mitra_profiles_owner_or_admin_update" ON public.mitra_profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- audit_logs (append-only; no UPDATE or DELETE policy for any client role)
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    public.is_super_admin()
    OR (public.is_field_admin() AND severity IN ('info', 'warning'))
  );

CREATE POLICY "audit_logs_authenticated_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (actor_user_id = auth.uid() OR public.is_admin());
