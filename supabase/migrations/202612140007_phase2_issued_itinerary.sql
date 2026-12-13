-- ----------------------------------------------------------------------------
-- MANVASAM Phase 2 — Migration 7
-- 202612140007_phase2_issued_itinerary.sql
--
-- The proposal promises a "verified itinerary issued" for every visit. Until
-- now the itinerary was derived on read from the village micro-circuit and the
-- booking's own lines, so it was a view rather than a record: nothing showed
-- who issued it, when, or what was actually confirmed for that visit.
--
-- This adds the record. One row per slot per booking, written only by an
-- administrator, readable by the parties to the booking.
--
-- Additive: one enum, one table, its policies. No existing object is changed.
-- It has NOT been applied to any hosted Supabase project.
-- ----------------------------------------------------------------------------

DO $$ BEGIN
  CREATE TYPE public.itinerary_slot AS ENUM ('morning', 'afternoon', 'evening', 'night');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.booking_itinerary_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  slot public.itinerary_slot NOT NULL,
  title text NOT NULL CHECK (length(trim(title)) > 0),
  detail text,
  is_verified boolean NOT NULL DEFAULT true,
  issued_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT booking_itinerary_items_unique_slot UNIQUE (booking_id, slot)
);

CREATE INDEX IF NOT EXISTS idx_booking_itinerary_items_booking
  ON public.booking_itinerary_items (booking_id);

ALTER TABLE public.booking_itinerary_items ENABLE ROW LEVEL SECURITY;

-- The parties to the booking may read the issued itinerary. The helpers come
-- from migration 202612140001 and already handle the recursion safely.
DROP POLICY IF EXISTS "itinerary_party_read" ON public.booking_itinerary_items;
CREATE POLICY "itinerary_party_read" ON public.booking_itinerary_items
  FOR SELECT TO authenticated
  USING (
    public.is_admin()
    OR public.is_booking_tourist(booking_itinerary_items.booking_id)
    OR public.is_booking_farmer(booking_itinerary_items.booking_id)
    OR public.is_booking_mitra(booking_itinerary_items.booking_id)
  );

-- Issuing is an administrator decision, like verification.
DROP POLICY IF EXISTS "itinerary_admin_write" ON public.booking_itinerary_items;
CREATE POLICY "itinerary_admin_write" ON public.booking_itinerary_items
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- End of migration 202612140007
-- ----------------------------------------------------------------------------
