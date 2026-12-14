-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612160005
-- Platform rate card and automatic quoting
--
-- The host was asked to type a price for every request. That is slow for a farmer
-- on a phone, and it meant a visitor could not see an amount until the host
-- happened to open the app. Instead the platform quotes, from a published rate
-- card, the moment a host accepts.
--
-- Two things this deliberately does NOT do:
--   * it does not remove the host's authority: a host can still decline a request,
--     and an administrator can correct a quote (audited);
--   * it does not invent a price per village. The rates below are a starting
--     point for rural Tamil Nadu, editable by an administrator without a deploy.
--
-- Rates are in rupees for readability; the quote is computed in paise.
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.platform_rate_card (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  unit text NOT NULL CHECK (unit IN ('per_participant', 'per_night', 'per_visitor_day', 'per_booking')),
  amount_inr numeric(10,2) NOT NULL CHECK (amount_inr >= 0),
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.platform_rate_card IS
  'Published prices the platform quotes from when a host accepts a booking. Editable by an administrator; never typed by a farmer per request.';

INSERT INTO public.platform_rate_card (code, label, unit, amount_inr, notes) VALUES
  ('experience.standard', 'Farm experience, per participant', 'per_participant', 350.00,
   'Seeded starting point for a half-day farm or knowledge session.'),
  ('experience.specialist', 'Specialist session (honey, seed, heritage walk), per participant', 'per_participant', 500.00,
   'Sessions needing preparation or a specialist custodian.'),
  ('stay.homestay', 'Homestay, per room per night', 'per_night', 1200.00,
   'One room, two guests, breakfast included.'),
  ('stay.farm_stay', 'Farm stay, per room per night', 'per_night', 1500.00,
   'Working farm stay with meals.'),
  ('meal.vegetarian', 'Home-cooked vegetarian meal, per visitor per day', 'per_visitor_day', 250.00,
   'Lunch and dinner from the host kitchen.'),
  ('mitra.assistance', 'Mitra language and field assistance, per booking', 'per_booking', 400.00,
   'Paid to the assigned Mitra, not the host.'),
  ('circuit.micro', 'Rural micro-circuit coordination, per booking', 'per_booking', 600.00,
   'Morning to night circuit with transport coordination.')
ON CONFLICT (code) DO NOTHING;

ALTER TABLE public.platform_rate_card ENABLE ROW LEVEL SECURITY;

-- Prices are public: a visitor should be able to see what a stay costs before
-- booking, and a host should see what the platform will quote on their behalf.
DROP POLICY IF EXISTS rate_card_public_read ON public.platform_rate_card;
CREATE POLICY rate_card_public_read ON public.platform_rate_card
  FOR SELECT TO anon, authenticated USING (is_active);

-- No write policy for any client role: rates are changed by an administrator
-- through a server action using the service role, and the change is audited.
