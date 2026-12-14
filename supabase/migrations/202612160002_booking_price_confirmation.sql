-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612160002
-- Farmer price confirmation
--
-- The payment model needs a confirmed amount before a tourist can be asked to
-- pay. A booking is created with total_amount_inr = 0, and guard_booking_updates
-- refuses every non-administrator change to a financial column. This adds the
-- missing step: the assigned farmer records the agreed total and their own share.
--
-- Why this runs as a server workflow rather than as the farmer's own session:
-- guard_booking_updates blocks financial column changes whenever auth.uid() is
-- set and the caller is not an administrator. A SECURITY DEFINER function invoked
-- by the farmer still carries the farmer's identity, so it would be refused. The
-- authorised path is the one the payments layer already uses: a server action
-- checks that the caller is the assigned host, then calls this function with the
-- service role and passes the actor explicitly.
--
-- Rules enforced here, not in the interface:
--   * the actor must be the assigned farmer, or a field/super administrator
--   * only while the booking is approved and unpaid
--   * amounts must be positive, and the host share may not exceed the total
--   * a paid booking's price is locked
--   * the change is audited and the tourist is notified
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.confirm_booking_price(
  p_booking_id uuid,
  p_actor_user_id uuid,
  p_total_inr numeric,
  p_farmer_allocation_inr numeric,
  p_note text DEFAULT NULL
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_farmer_user uuid;
  v_is_farmer boolean := false;
  v_is_admin boolean := false;
BEGIN
  IF p_actor_user_id IS NULL THEN
    RAISE EXCEPTION 'MANVASAM_FORBIDDEN: an actor is required';
  END IF;

  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_BOOKING_NOT_FOUND: no booking %', p_booking_id;
  END IF;

  SELECT user_id INTO v_farmer_user FROM public.farmer_profiles WHERE id = v_booking.farmer_id;
  v_is_farmer := v_farmer_user IS NOT NULL AND v_farmer_user = p_actor_user_id;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    WHERE ur.user_id = p_actor_user_id
      AND ur.role_code IN ('field_admin', 'super_admin')
  ) INTO v_is_admin;

  IF NOT (v_is_farmer OR v_is_admin) THEN
    RAISE EXCEPTION 'MANVASAM_FORBIDDEN: only the assigned host may confirm this price';
  END IF;

  IF v_booking.status NOT IN ('confirmed', 'payment_pending') THEN
    RAISE EXCEPTION 'MANVASAM_PRICE_STATE_INVALID: a price can only be confirmed on an approved, unpaid booking (status is %)', v_booking.status;
  END IF;

  IF p_total_inr IS NULL OR p_total_inr <= 0 THEN
    RAISE EXCEPTION 'MANVASAM_PRICE_INVALID: the total must be greater than zero';
  END IF;

  IF p_farmer_allocation_inr IS NULL OR p_farmer_allocation_inr <= 0 THEN
    RAISE EXCEPTION 'MANVASAM_PRICE_INVALID: the host share must be greater than zero';
  END IF;

  IF p_farmer_allocation_inr > p_total_inr THEN
    RAISE EXCEPTION 'MANVASAM_PRICE_INVALID: the host share cannot exceed the total';
  END IF;

  IF NOT v_is_admin AND EXISTS (
    SELECT 1 FROM public.payment_orders
    WHERE booking_id = p_booking_id AND status = 'paid'
  ) THEN
    RAISE EXCEPTION 'MANVASAM_PRICE_LOCKED: the tourist has already paid this booking';
  END IF;

  UPDATE public.bookings
     SET total_amount_inr = p_total_inr,
         farmer_allocation_inr = p_farmer_allocation_inr,
         platform_fee_inr = p_total_inr - p_farmer_allocation_inr,
         quotation_status = 'host_confirmed',
         updated_at = now()
   WHERE id = p_booking_id;

  INSERT INTO public.audit_logs (actor_user_id, action, entity_type, entity_id, severity, metadata)
  VALUES (
    p_actor_user_id,
    'booking.price_confirmed',
    'booking',
    p_booking_id,
    'info',
    jsonb_build_object(
      'total_inr', p_total_inr,
      'farmer_allocation_inr', p_farmer_allocation_inr,
      'note', p_note,
      'actor_is_admin', v_is_admin
    )
  );

  INSERT INTO public.notifications (recipient_user_id, booking_id, event_type, channel, title, body, action_url)
  VALUES (
    v_booking.tourist_user_id,
    p_booking_id,
    'payment.requested',
    'in_app',
    'Your host has confirmed the price',
    'Booking ' || v_booking.booking_reference || ' is ready for payment.',
    '/bookings/' || v_booking.booking_reference
  );

  RETURN p_total_inr;
END;
$$;

COMMENT ON FUNCTION public.confirm_booking_price(uuid, uuid, numeric, numeric, text) IS
  'The assigned host records the agreed total and their share before the tourist pays. Called by a server action with the service role, after the action has verified the caller. Audited; the tourist is notified.';

-- Server workflow only: the actor is passed explicitly, so a browser session must
-- never be able to call this directly.
REVOKE ALL ON FUNCTION public.confirm_booking_price(uuid, uuid, numeric, numeric, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_booking_price(uuid, uuid, numeric, numeric, text) TO service_role;
