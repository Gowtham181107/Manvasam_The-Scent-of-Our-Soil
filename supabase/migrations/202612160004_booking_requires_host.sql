-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612160004
-- A booking must belong to a host
--
-- Found on the live pilot: a visitor booked Sitheri Hills, which has no farmer
-- profile, so the row was stored with farmer_id = NULL. Two things followed:
--
--   * no host ever saw the request, because the farmer's queue filters on their own
--     id — the visitor was told a host had been asked;
--   * the availability shown for those dates was village-level only, because the
--     farmer-block check needs a farmer id, so a host's blocked date could never
--     apply to a booking that had no host.
--
-- The application refuses this in the form, but a rule that only exists in the
-- interface is not a rule. This enforces it in the database for every caller that
-- is not an administrator.
--
-- Administrators keep the ability to create a booking without a host, because a
-- field officer may record a village-level arrangement before a custodian is
-- onboarded.
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.guard_booking_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    -- A visitor cannot create a request that no host can answer.
    IF NEW.farmer_id IS NULL THEN
      RAISE EXCEPTION 'MANVASAM_HOST_REQUIRED: this village has no host accepting requests yet, so nothing was sent';
    END IF;

    NEW.tourist_user_id := auth.uid();
    NEW.status := 'submitted';
    NEW.quotation_status := 'preliminary_pending_verification';
    NEW.total_amount_inr := 0; NEW.farmer_allocation_inr := 0; NEW.accommodation_allocation_inr := 0;
    NEW.mitra_allocation_inr := 0; NEW.transport_allocation_inr := 0; NEW.meal_allocation_inr := 0; NEW.platform_fee_inr := 0;
    NEW.host_decision := 'pending'; NEW.host_decided_at := NULL; NEW.host_decision_by_user_id := NULL;
    NEW.host_decision_mode := NULL; NEW.host_confirmation_channel := NULL; NEW.host_decision_note := NULL; NEW.cancelled_at := NULL;
  END IF;

  IF auth.uid() IS NOT NULL THEN
    PERFORM public.reserve_booking_capacity(NEW.id, NEW.village_id, NEW.farmer_id, NEW.accommodation_id, NEW.arrival_date, NEW.departure_date, NEW.visitor_count);
    IF NOT public.is_admin() THEN
      NEW.status := 'awaiting_host_response';
      NEW.hold_expires_at := now() + interval '7 days';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.guard_booking_insert() IS
  'Forces server-owned fields on insert and refuses a visitor-created request with no host. Administrators may still create host-less bookings.';
