-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612160001
-- Payment foundation
--
-- Checkpoint 7 / payment increment 1.
--
-- The schema already models a tourist milestone schedule (before/during/after)
-- with a platform fee, in `payments` and `platform_payment_policies`. This
-- migration does NOT replace that: the milestone columns stay exactly as they
-- are. It adds the policy and the records the agreed model needs:
--
--   tourist  → pays the full confirmed amount once, after the farmer approves
--   farmer   → settles in two instalments, 50% advance / 50% final
--
-- Money is stored in integer minor units (paise). The existing numeric INR
-- columns are left untouched for the milestone model; nothing is converted or
-- deleted.
--
-- All writes are server-owned: these tables have SELECT policies only. Financial
-- rows are written by server actions through the service-role client after an
-- explicit role check, never by a browser session.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 1. Policy: the tourist payment mode and the farmer split
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tourist_payment_mode') THEN
    CREATE TYPE public.tourist_payment_mode AS ENUM ('full_after_approval', 'milestones');
  END IF;
END $$;

ALTER TABLE public.platform_payment_policies
  ADD COLUMN IF NOT EXISTS tourist_payment_mode public.tourist_payment_mode
    NOT NULL DEFAULT 'full_after_approval',
  ADD COLUMN IF NOT EXISTS farmer_advance_pct numeric(5,2) NOT NULL DEFAULT 50.00,
  ADD COLUMN IF NOT EXISTS farmer_final_pct numeric(5,2) NOT NULL DEFAULT 50.00,
  ADD COLUMN IF NOT EXISTS dispute_window_hours integer NOT NULL DEFAULT 72;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'payment_policy_farmer_split_valid'
  ) THEN
    ALTER TABLE public.platform_payment_policies
      ADD CONSTRAINT payment_policy_farmer_split_valid
      CHECK (
        farmer_advance_pct >= 0
        AND farmer_final_pct >= 0
        AND farmer_advance_pct + farmer_final_pct = 100
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'payment_policy_platform_fee_valid'
  ) THEN
    ALTER TABLE public.platform_payment_policies
      ADD CONSTRAINT payment_policy_platform_fee_valid
      CHECK (platform_fee_pct >= 0 AND platform_fee_pct < 100);
  END IF;
END $$;

COMMENT ON COLUMN public.platform_payment_policies.farmer_advance_pct IS
  'Share of the eligible farmer payout released when the tourist payment is verified.';
COMMENT ON COLUMN public.platform_payment_policies.farmer_final_pct IS
  'Share released after visit completion is verified and the dispute window closes.';

-- ----------------------------------------------------------------------------
-- 2. Payment orders: one per confirmed booking
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_order_status') THEN
    CREATE TYPE public.payment_order_status AS ENUM
      ('created', 'pending', 'paid', 'failed', 'expired', 'cancelled');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  order_reference text NOT NULL,
  provider text NOT NULL,
  provider_order_id text,
  amount_minor bigint NOT NULL,
  currency char(3) NOT NULL DEFAULT 'INR',
  status public.payment_order_status NOT NULL DEFAULT 'created',
  idempotency_key text NOT NULL,
  expires_at timestamptz,
  paid_at timestamptz,
  verified_at timestamptz,
  verification_source text,
  provider_payment_id text,
  failure_reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_orders_amount_positive CHECK (amount_minor > 0),
  CONSTRAINT payment_orders_currency_india CHECK (currency = 'INR'),
  CONSTRAINT payment_orders_reference_unique UNIQUE (order_reference),
  CONSTRAINT payment_orders_idempotency_unique UNIQUE (idempotency_key)
);

COMMENT ON TABLE public.payment_orders IS
  'One tourist payment per booking. Amount is integer paise; the server owns every column after insert.';

-- At most one live order per booking; a paid order stays as the record of truth.
CREATE UNIQUE INDEX IF NOT EXISTS payment_orders_one_live_per_booking
  ON public.payment_orders (booking_id)
  WHERE status IN ('created', 'pending');

CREATE UNIQUE INDEX IF NOT EXISTS payment_orders_provider_order
  ON public.payment_orders (provider, provider_order_id)
  WHERE provider_order_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS payment_orders_provider_payment
  ON public.payment_orders (provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS payment_orders_booking_idx
  ON public.payment_orders (booking_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. Farmer settlement ledger: two rows per paid booking, one per instalment
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'settlement_milestone') THEN
    CREATE TYPE public.settlement_milestone AS ENUM ('advance', 'final');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'settlement_ledger_status') THEN
    CREATE TYPE public.settlement_ledger_status AS ENUM
      ('eligible', 'queued', 'processing', 'paid', 'failed', 'reversed', 'on_hold');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.farmer_settlement_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  farmer_id uuid NOT NULL REFERENCES public.farmer_profiles(id) ON DELETE RESTRICT,
  payment_order_id uuid REFERENCES public.payment_orders(id) ON DELETE SET NULL,
  milestone public.settlement_milestone NOT NULL,
  amount_minor bigint NOT NULL,
  currency char(3) NOT NULL DEFAULT 'INR',
  status public.settlement_ledger_status NOT NULL DEFAULT 'eligible',
  provider_reference text,
  idempotency_key text NOT NULL,
  eligible_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  failed_reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT settlement_ledger_amount_positive CHECK (amount_minor > 0),
  CONSTRAINT settlement_ledger_currency_india CHECK (currency = 'INR'),
  -- The anti-duplicate rule: one advance and one final per booking, ever.
  CONSTRAINT settlement_ledger_one_per_milestone UNIQUE (booking_id, milestone),
  CONSTRAINT settlement_ledger_idempotency_unique UNIQUE (idempotency_key)
);

COMMENT ON TABLE public.farmer_settlement_ledger IS
  'What MANVASAM owes a farmer, and in which instalment. A paid row means the provider confirmed a transfer; a queued row means a human must still send it.';

CREATE INDEX IF NOT EXISTS settlement_ledger_farmer_idx
  ON public.farmer_settlement_ledger (farmer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS settlement_ledger_queue_idx
  ON public.farmer_settlement_ledger (status)
  WHERE status IN ('queued', 'processing', 'failed');

-- ----------------------------------------------------------------------------
-- 4. Webhook events: processed once, replay-safe
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  event_type text NOT NULL,
  signature_verified boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL,
  processed_at timestamptz,
  outcome text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_webhook_event_unique UNIQUE (provider, provider_event_id)
);

COMMENT ON TABLE public.payment_webhook_events IS
  'Every webhook delivery, keyed by the provider event id so a replay is a no-op.';

CREATE INDEX IF NOT EXISTS payment_webhook_unprocessed_idx
  ON public.payment_webhook_events (created_at)
  WHERE processed_at IS NULL;

-- ----------------------------------------------------------------------------
-- 5. updated_at triggers, reusing the existing helper
-- ----------------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_payment_orders_updated_at ON public.payment_orders;
CREATE TRIGGER trg_payment_orders_updated_at
  BEFORE UPDATE ON public.payment_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_settlement_ledger_updated_at ON public.farmer_settlement_ledger;
CREATE TRIGGER trg_settlement_ledger_updated_at
  BEFORE UPDATE ON public.farmer_settlement_ledger
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. RLS: read for the parties, write for nobody but the server
-- ----------------------------------------------------------------------------
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_settlement_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

-- A tourist reads the payment orders for their own bookings.
DROP POLICY IF EXISTS payment_orders_tourist_read ON public.payment_orders;
CREATE POLICY payment_orders_tourist_read ON public.payment_orders
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = payment_orders.booking_id
        AND b.tourist_user_id = auth.uid()
    )
  );

-- The assigned farmer reads the payment order for their booking (they need to
-- know the tourist has paid), but sees no provider credentials in it.
DROP POLICY IF EXISTS payment_orders_farmer_read ON public.payment_orders;
CREATE POLICY payment_orders_farmer_read ON public.payment_orders
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      JOIN public.farmer_profiles fp ON fp.id = b.farmer_id
      WHERE b.id = payment_orders.booking_id
        AND fp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS payment_orders_admin_read ON public.payment_orders;
CREATE POLICY payment_orders_admin_read ON public.payment_orders
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- A farmer reads only their own settlement rows.
DROP POLICY IF EXISTS settlement_ledger_farmer_read ON public.farmer_settlement_ledger;
CREATE POLICY settlement_ledger_farmer_read ON public.farmer_settlement_ledger
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.farmer_profiles fp
      WHERE fp.id = farmer_settlement_ledger.farmer_id
        AND fp.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS settlement_ledger_tourist_read ON public.farmer_settlement_ledger;
CREATE POLICY settlement_ledger_tourist_read ON public.farmer_settlement_ledger
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = farmer_settlement_ledger.booking_id
        AND b.tourist_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS settlement_ledger_admin_read ON public.farmer_settlement_ledger;
CREATE POLICY settlement_ledger_admin_read ON public.farmer_settlement_ledger
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- Webhook records are for administrators only; no party reads them.
DROP POLICY IF EXISTS webhook_events_admin_read ON public.payment_webhook_events;
CREATE POLICY webhook_events_admin_read ON public.payment_webhook_events
  FOR SELECT TO authenticated
  USING (public.is_admin());

-- No INSERT/UPDATE/DELETE policy exists for anon or authenticated on any of the
-- three tables. Financial writes go through server actions using the service
-- role, after an explicit role check. This is deliberate: a compromised browser
-- session cannot create a payment, mark it paid, or move a settlement.

COMMENT ON POLICY payment_orders_tourist_read ON public.payment_orders IS
  'Read-only. Writes are server-side only; see docs/payment-architecture.md.';
