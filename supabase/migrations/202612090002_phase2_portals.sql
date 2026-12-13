-- ============================================================================
-- MANVASAM (மண் வாசம்) - Phase 2 Portals & Ecosystem Migration
-- Extends Phase 1 without duplicating existing tables.
-- Adds: Experiences, Accommodations, Food Offerings, Attractions, Micro-Circuits,
-- Availability & Capacity Blocks, Farmer-Mitra Associations, Configurable Payment
-- Policies, Bookings, Visitor Minimization, Mitra Assignments, Assisted Farmer
-- Attribution Ledger, Sandbox Milestone Payments, Notifications, Grievances & Reviews.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Phase 2 Enums
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'experience_category') THEN
    CREATE TYPE public.experience_category AS ENUM (
      'agricultural_learning',
      'seed_crop_knowledge',
      'millet_food_workshop',
      'traditional_craft',
      'indigenous_farming',
      'culinary_cultural',
      'ecological_nature',
      'knowledge_sharing'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_status') THEN
    CREATE TYPE public.booking_status AS ENUM (
      'draft',
      'submitted',
      'capacity_validation',
      'awaiting_host_response',
      'awaiting_mitra_assignment',
      'confirmed',
      'payment_pending',
      'partially_paid',
      'in_progress',
      'completed',
      'settlement_pending',
      'settled',
      'cancelled',
      'disputed'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'assignment_status') THEN
    CREATE TYPE public.assignment_status AS ENUM (
      'pending',
      'accepted',
      'in_progress',
      'completed',
      'rejected',
      'reassigned'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_milestone_stage') THEN
    CREATE TYPE public.payment_milestone_stage AS ENUM (
      'before_visit',
      'during_visit',
      'after_visit'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transaction_status') THEN
    CREATE TYPE public.transaction_status AS ENUM (
      'pending',
      'sandbox_authorized',
      'sandbox_captured',
      'failed',
      'refunded'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'settlement_status') THEN
    CREATE TYPE public.settlement_status AS ENUM (
      'pending',
      'scheduled',
      'settled_sandbox',
      'on_hold',
      'disputed'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'grievance_status') THEN
    CREATE TYPE public.grievance_status AS ENUM (
      'open',
      'in_review',
      'escalated',
      'resolved',
      'closed'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_channel') THEN
    CREATE TYPE public.notification_channel AS ENUM (
      'in_app',
      'email',
      'sms',
      'whatsapp'
    );
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Experiences, Accommodations, Food Offerings, Attractions, Micro-Circuits
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.village_experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  farmer_id uuid REFERENCES public.farmer_profiles(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  title_en text NOT NULL,
  title_ta text,
  title_hi text,
  category public.experience_category NOT NULL,
  description_en text NOT NULL,
  description_ta text,
  description_hi text,
  duration_hours numeric(4,1) NOT NULL DEFAULT 3.0 CHECK (duration_hours > 0),
  max_participants integer CHECK (max_participants IS NULL OR max_participants > 0),
  price_per_person_inr numeric(10,2) CHECK (price_per_person_inr IS NULL OR price_per_person_inr >= 0),
  is_price_verified boolean NOT NULL DEFAULT false,
  photography_allowed boolean NOT NULL DEFAULT false,
  requires_mitra_translation boolean NOT NULL DEFAULT false,
  seasonal_notes text,
  image_url text,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.accommodations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  host_id uuid REFERENCES public.host_profiles(id) ON DELETE SET NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  accommodation_type public.accommodation_type NOT NULL DEFAULT 'homestay',
  description text NOT NULL,
  max_guests integer CHECK (max_guests IS NULL OR max_guests > 0),
  nightly_rate_inr numeric(10,2) CHECK (nightly_rate_inr IS NULL OR nightly_rate_inr >= 0),
  is_price_verified boolean NOT NULL DEFAULT false,
  amenities text[] NOT NULL DEFAULT '{}',
  image_url text,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.food_offerings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  host_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  name text NOT NULL,
  meal_type text NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'refreshment')),
  dietary_tags text[] NOT NULL DEFAULT '{}',
  description text NOT NULL,
  price_per_person_inr numeric(10,2) CHECK (price_per_person_inr IS NULL OR price_per_person_inr >= 0),
  is_price_verified boolean NOT NULL DEFAULT false,
  image_url text,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.attractions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  name text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  distance_km numeric(6,2),
  estimated_travel_minutes integer,
  access_permission_required boolean NOT NULL DEFAULT false,
  access_notes text,
  is_authorized_for_tourism boolean NOT NULL DEFAULT false,
  latitude numeric(9,6),
  longitude numeric(9,6),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.micro_circuits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  summary text NOT NULL,
  morning_plan text NOT NULL,
  afternoon_plan text NOT NULL,
  evening_plan text NOT NULL,
  night_plan text,
  transport_notes text,
  additional_price_inr numeric(10,2) CHECK (additional_price_inr IS NULL OR additional_price_inr >= 0),
  is_price_verified boolean NOT NULL DEFAULT false,
  verification_status public.verification_status NOT NULL DEFAULT 'pending_verification',
  is_active boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 3. Availability Blocks, Farmer-Mitra Associations & Payment Policies
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.availability_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN ('village', 'farmer', 'experience', 'accommodation', 'mitra')),
  entity_id uuid NOT NULL,
  block_date date NOT NULL,
  is_blocked boolean NOT NULL DEFAULT true,
  remaining_capacity integer CHECK (remaining_capacity IS NULL OR remaining_capacity >= 0),
  reason text,
  created_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entity_type, entity_id, block_date)
);

CREATE TABLE IF NOT EXISTS public.farmer_mitra_associations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL REFERENCES public.farmer_profiles(id) ON DELETE CASCADE,
  mitra_id uuid NOT NULL REFERENCES public.mitra_profiles(id) ON DELETE CASCADE,
  association_role text NOT NULL DEFAULT 'primary' CHECK (association_role IN ('primary', 'backup')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (farmer_id, mitra_id)
);

CREATE TABLE IF NOT EXISTS public.platform_payment_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  village_id uuid REFERENCES public.villages(id) ON DELETE CASCADE,
  before_visit_pct numeric(5,2) NOT NULL DEFAULT 30.00,
  during_visit_pct numeric(5,2) NOT NULL DEFAULT 30.00,
  after_visit_pct numeric(5,2) NOT NULL DEFAULT 40.00,
  platform_fee_pct numeric(5,2) NOT NULL DEFAULT 8.00,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  updated_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT milestone_pct_sum_100 CHECK (
    before_visit_pct + during_visit_pct + after_visit_pct = 100.00
  )
);

-- ----------------------------------------------------------------------------
-- 4. Central Booking, Experiences, Meals, Visitors & Mitra Assignments
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_reference text NOT NULL UNIQUE,
  tourist_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE RESTRICT,
  farmer_id uuid REFERENCES public.farmer_profiles(id) ON DELETE SET NULL,
  accommodation_id uuid REFERENCES public.accommodations(id) ON DELETE SET NULL,
  micro_circuit_id uuid REFERENCES public.micro_circuits(id) ON DELETE SET NULL,
  arrival_date date NOT NULL,
  departure_date date NOT NULL,
  visitor_count integer NOT NULL CHECK (visitor_count > 0),
  preferred_language public.preferred_language NOT NULL DEFAULT 'en',
  language_assistance_required boolean NOT NULL DEFAULT false,
  dietary_notes text,
  special_requests text,
  status public.booking_status NOT NULL DEFAULT 'submitted',
  quotation_status text NOT NULL DEFAULT 'preliminary_pending_verification',
  total_amount_inr numeric(12,2) NOT NULL DEFAULT 0,
  farmer_allocation_inr numeric(12,2) NOT NULL DEFAULT 0,
  accommodation_allocation_inr numeric(12,2) NOT NULL DEFAULT 0,
  mitra_allocation_inr numeric(12,2) NOT NULL DEFAULT 0,
  transport_allocation_inr numeric(12,2) NOT NULL DEFAULT 0,
  meal_allocation_inr numeric(12,2) NOT NULL DEFAULT 0,
  platform_fee_inr numeric(12,2) NOT NULL DEFAULT 0,
  host_decision text NOT NULL DEFAULT 'pending' CHECK (host_decision IN ('pending', 'accepted', 'rejected')),
  host_decided_at timestamptz,
  host_decision_by_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  host_decision_mode text CHECK (host_decision_mode IN ('direct_farmer', 'mitra_assisted')),
  host_confirmation_channel text,
  host_decision_note text,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT valid_date_range CHECK (departure_date >= arrival_date)
);

CREATE TABLE IF NOT EXISTS public.booking_experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  experience_id uuid NOT NULL REFERENCES public.village_experiences(id) ON DELETE RESTRICT,
  participant_count integer NOT NULL CHECK (participant_count > 0),
  unit_price_inr numeric(10,2) NOT NULL DEFAULT 0,
  line_total_inr numeric(10,2) NOT NULL DEFAULT 0,
  UNIQUE (booking_id, experience_id)
);

CREATE TABLE IF NOT EXISTS public.booking_food_selections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  food_offering_id uuid NOT NULL REFERENCES public.food_offerings(id) ON DELETE RESTRICT,
  meal_count integer NOT NULL DEFAULT 1 CHECK (meal_count > 0),
  unit_price_inr numeric(10,2) NOT NULL DEFAULT 0,
  UNIQUE (booking_id, food_offering_id)
);

CREATE TABLE IF NOT EXISTS public.booking_visitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  visitor_label text NOT NULL,
  age_band text,
  accessibility_or_dietary_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.booking_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  mitra_id uuid NOT NULL REFERENCES public.mitra_profiles(id) ON DELETE RESTRICT,
  farmer_id uuid REFERENCES public.farmer_profiles(id) ON DELETE SET NULL,
  assignment_type text NOT NULL DEFAULT 'tourist_coordination' CHECK (
    assignment_type IN ('tourist_coordination', 'farmer_onboarding', 'assisted_booking_confirmation', 'visit_execution')
  ),
  status public.assignment_status NOT NULL DEFAULT 'pending',
  meeting_point text,
  transport_notes text,
  instructions text,
  assigned_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  accepted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. Assisted Farmer Attribution Ledger (Non-Impersonation Safeguard)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assisted_farmer_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mitra_profile_id uuid NOT NULL REFERENCES public.mitra_profiles(id) ON DELETE RESTRICT,
  mitra_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  farmer_profile_id uuid NOT NULL REFERENCES public.farmer_profiles(id) ON DELETE RESTRICT,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  experience_id uuid REFERENCES public.village_experiences(id) ON DELETE SET NULL,
  action_type text NOT NULL,
  farmer_explicit_decision text NOT NULL CHECK (
    farmer_explicit_decision IN ('accepted', 'rejected', 'approved_listing', 'updated_availability', 'submitted_info')
  ),
  confirmation_method text NOT NULL CHECK (
    confirmation_method IN ('phone_call', 'in_person_visit', 'sms_reply', 'whatsapp_voice', 'written_consent')
  ),
  notes text,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. Sandbox Payment Ledger, Notifications, Grievances & Reviews
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  transaction_reference text NOT NULL UNIQUE,
  milestone_stage public.payment_milestone_stage NOT NULL,
  percentage_applied numeric(5,2) NOT NULL,
  amount_inr numeric(12,2) NOT NULL DEFAULT 0,
  provider_adapter text NOT NULL DEFAULT 'sandbox_mock_adapter',
  is_sandbox boolean NOT NULL DEFAULT true,
  transaction_status public.transaction_status NOT NULL DEFAULT 'pending',
  settlement_status public.settlement_status NOT NULL DEFAULT 'pending',
  refund_status text NOT NULL DEFAULT 'none',
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  channel public.notification_channel NOT NULL DEFAULT 'in_app',
  title text NOT NULL,
  body text NOT NULL,
  action_url text,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  delivery_status text NOT NULL DEFAULT 'delivered_in_app',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.grievances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE RESTRICT,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  village_id uuid REFERENCES public.villages(id) ON DELETE SET NULL,
  category text NOT NULL,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'emergency')),
  subject text NOT NULL,
  description text NOT NULL,
  status public.grievance_status NOT NULL DEFAULT 'open',
  assigned_admin_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  tourist_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  village_id uuid NOT NULL REFERENCES public.villages(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  heritage_authenticity_rating integer CHECK (heritage_authenticity_rating BETWEEN 1 AND 5),
  comment text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. Indexes & Updated-At Triggers
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_experiences_village_active ON public.village_experiences (village_id, is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_accommodations_village_active ON public.accommodations (village_id, is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_food_village_active ON public.food_offerings (village_id, is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_availability_lookup ON public.availability_blocks (entity_type, entity_id, block_date);
CREATE INDEX IF NOT EXISTS idx_bookings_tourist ON public.bookings (tourist_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_village_dates ON public.bookings (village_id, arrival_date, departure_date);
CREATE INDEX IF NOT EXISTS idx_bookings_farmer ON public.bookings (farmer_id, status);
CREATE INDEX IF NOT EXISTS idx_assignments_mitra ON public.booking_assignments (mitra_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications (recipient_user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_grievances_status ON public.grievances (status, severity, created_at DESC);

DROP TRIGGER IF EXISTS trg_experiences_updated_at ON public.village_experiences;
CREATE TRIGGER trg_experiences_updated_at BEFORE UPDATE ON public.village_experiences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_accommodations_updated_at ON public.accommodations;
CREATE TRIGGER trg_accommodations_updated_at BEFORE UPDATE ON public.accommodations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_food_updated_at ON public.food_offerings;
CREATE TRIGGER trg_food_updated_at BEFORE UPDATE ON public.food_offerings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_attractions_updated_at ON public.attractions;
CREATE TRIGGER trg_attractions_updated_at BEFORE UPDATE ON public.attractions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_circuits_updated_at ON public.micro_circuits;
CREATE TRIGGER trg_circuits_updated_at BEFORE UPDATE ON public.micro_circuits FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_payment_policies_updated_at ON public.platform_payment_policies;
CREATE TRIGGER trg_payment_policies_updated_at BEFORE UPDATE ON public.platform_payment_policies FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_assignments_updated_at ON public.booking_assignments;
CREATE TRIGGER trg_assignments_updated_at BEFORE UPDATE ON public.booking_assignments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_grievances_updated_at ON public.grievances;
CREATE TRIGGER trg_grievances_updated_at BEFORE UPDATE ON public.grievances FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Row Level Security (RLS) for All Phase 2 Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.village_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accommodations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_offerings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attractions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.micro_circuits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.availability_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_mitra_associations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_payment_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_food_selections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_visitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assisted_farmer_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Public catalog reads (pilot preview & verified items; admin reads all; owners manage own)
CREATE POLICY "experiences_public_or_owner_read" ON public.village_experiences
  FOR SELECT USING (
    deleted_at IS NULL AND (
      is_active = true
      OR public.is_admin()
      OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_id AND fp.user_id = auth.uid())
    )
  );

CREATE POLICY "experiences_farmer_insert" ON public.village_experiences
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_id AND fp.user_id = auth.uid())
  );

CREATE POLICY "experiences_owner_or_admin_update" ON public.village_experiences
  FOR UPDATE TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_id AND fp.user_id = auth.uid())
  );

CREATE POLICY "accommodations_public_or_owner_read" ON public.accommodations
  FOR SELECT USING (
    deleted_at IS NULL AND (
      is_active = true
      OR public.is_admin()
      OR EXISTS (SELECT 1 FROM public.host_profiles hp WHERE hp.id = host_id AND hp.user_id = auth.uid())
    )
  );

CREATE POLICY "accommodations_host_or_admin_write" ON public.accommodations
  FOR ALL TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.host_profiles hp WHERE hp.id = host_id AND hp.user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.host_profiles hp WHERE hp.id = host_id AND hp.user_id = auth.uid())
  );

CREATE POLICY "food_public_or_owner_read" ON public.food_offerings
  FOR SELECT USING (
    deleted_at IS NULL AND (is_active = true OR public.is_admin() OR host_user_id = auth.uid())
  );

CREATE POLICY "food_owner_or_admin_write" ON public.food_offerings
  FOR ALL TO authenticated
  USING (public.is_admin() OR host_user_id = auth.uid())
  WITH CHECK (public.is_admin() OR host_user_id = auth.uid());

CREATE POLICY "attractions_read" ON public.attractions
  FOR SELECT USING (is_authorized_for_tourism = true OR public.is_admin());

CREATE POLICY "attractions_admin_write" ON public.attractions
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "circuits_read" ON public.micro_circuits
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "circuits_admin_write" ON public.micro_circuits
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "availability_read" ON public.availability_blocks
  FOR SELECT USING (true);

CREATE POLICY "availability_owner_or_admin_write" ON public.availability_blocks
  FOR ALL TO authenticated
  USING (public.is_admin() OR created_by = auth.uid())
  WITH CHECK (public.is_admin() OR created_by = auth.uid());

CREATE POLICY "farmer_mitra_assoc_read" ON public.farmer_mitra_associations
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_id AND fp.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.mitra_profiles mp WHERE mp.id = mitra_id AND mp.user_id = auth.uid())
  );

CREATE POLICY "farmer_mitra_assoc_admin_write" ON public.farmer_mitra_associations
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "payment_policies_read" ON public.platform_payment_policies
  FOR SELECT USING (true);

CREATE POLICY "payment_policies_super_admin_write" ON public.platform_payment_policies
  FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

-- Bookings: tourist, assigned farmer, assigned mitra, or admins only
CREATE POLICY "bookings_scoped_read" ON public.bookings
  FOR SELECT TO authenticated
  USING (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_id AND fp.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.booking_assignments ba
      JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
      WHERE ba.booking_id = id AND mp.user_id = auth.uid()
    )
  );

CREATE POLICY "bookings_tourist_insert" ON public.bookings
  FOR INSERT TO authenticated
  WITH CHECK (tourist_user_id = auth.uid() OR public.is_admin());

CREATE POLICY "bookings_scoped_update" ON public.bookings
  FOR UPDATE TO authenticated
  USING (
    tourist_user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_id AND fp.user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.booking_assignments ba
      JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id
      WHERE ba.booking_id = id AND mp.user_id = auth.uid()
    )
  );

CREATE POLICY "booking_experiences_scoped_access" ON public.booking_experiences
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (
      b.tourist_user_id = auth.uid()
      OR public.is_admin()
      OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = b.farmer_id AND fp.user_id = auth.uid())
      OR EXISTS (SELECT 1 FROM public.booking_assignments ba JOIN public.mitra_profiles mp ON mp.id = ba.mitra_id WHERE ba.booking_id = b.id AND mp.user_id = auth.uid())
    ))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.tourist_user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY "booking_food_scoped_access" ON public.booking_food_selections
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (
      b.tourist_user_id = auth.uid() OR public.is_admin()
    ))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.tourist_user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY "booking_visitors_scoped_access" ON public.booking_visitors
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (
      b.tourist_user_id = auth.uid() OR public.is_admin()
    ))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.tourist_user_id = auth.uid() OR public.is_admin()))
  );

CREATE POLICY "assignments_scoped_read" ON public.booking_assignments
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.mitra_profiles mp WHERE mp.id = mitra_id AND mp.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_id AND fp.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.tourist_user_id = auth.uid())
  );

CREATE POLICY "assignments_mitra_or_admin_write" ON public.booking_assignments
  FOR ALL TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.mitra_profiles mp WHERE mp.id = mitra_id AND mp.user_id = auth.uid())
  )
  WITH CHECK (public.is_admin());

-- Assisted farmer actions: append-only attribution
CREATE POLICY "assisted_actions_scoped_read" ON public.assisted_farmer_actions
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR mitra_user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = farmer_profile_id AND fp.user_id = auth.uid())
  );

CREATE POLICY "assisted_actions_mitra_insert" ON public.assisted_farmer_actions
  FOR INSERT TO authenticated
  WITH CHECK (mitra_user_id = auth.uid() OR public.is_admin());

-- Payments
CREATE POLICY "payments_scoped_read" ON public.payments
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (
      b.tourist_user_id = auth.uid()
      OR EXISTS (SELECT 1 FROM public.farmer_profiles fp WHERE fp.id = b.farmer_id AND fp.user_id = auth.uid())
    ))
  );

CREATE POLICY "payments_scoped_insert_update" ON public.payments
  FOR ALL TO authenticated
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.tourist_user_id = auth.uid())
  )
  WITH CHECK (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.tourist_user_id = auth.uid())
  );

-- Notifications: strict recipient read/update; authenticated/admin insert
CREATE POLICY "notifications_recipient_read" ON public.notifications
  FOR SELECT TO authenticated
  USING (recipient_user_id = auth.uid() OR public.is_admin());

CREATE POLICY "notifications_recipient_update" ON public.notifications
  FOR UPDATE TO authenticated
  USING (recipient_user_id = auth.uid() OR public.is_admin());

CREATE POLICY "notifications_system_insert" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Grievances
CREATE POLICY "grievances_reporter_or_admin_read" ON public.grievances
  FOR SELECT TO authenticated
  USING (reporter_user_id = auth.uid() OR public.is_admin());

CREATE POLICY "grievances_reporter_insert" ON public.grievances
  FOR INSERT TO authenticated
  WITH CHECK (reporter_user_id = auth.uid());

CREATE POLICY "grievances_admin_update" ON public.grievances
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Reviews
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT USING (is_published = true OR public.is_admin() OR tourist_user_id = auth.uid());

CREATE POLICY "reviews_tourist_insert" ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (tourist_user_id = auth.uid());
