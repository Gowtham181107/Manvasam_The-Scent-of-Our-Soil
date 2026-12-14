-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612160003
-- Visit completion, tourist confirmation and dispute
--
-- The final instalment may only be released after the visit actually happened and
-- the visitor has had a chance to object. This adds the three facts that decision
-- needs, and the server workflows that record them.
--
--   farmer   marks the visit complete        (confirmed / in_progress → completed)
--   visitor  confirms, or opens a dispute    (completed → disputed)
--   admin    releases the final instalment   (separate action, after the window)
--
-- All three run as service-role workflows: guard_booking_updates refuses
-- non-administrator status changes into financial states, and a dispute is a
-- financial fact. The server action authorises the caller and passes the actor
-- explicitly, exactly as the price confirmation does.
-- ----------------------------------------------------------------------------

ALTER TABLE public.bookings
  -- The booking lifecycle already references a completion time, but no column was
  -- ever created for it; this adds the missing one alongside the dispute facts.
  ADD COLUMN IF NOT EXISTS completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS completion_confirmed_at timestamptz,
  ADD COLUMN IF NOT EXISTS dispute_opened_at timestamptz,
  ADD COLUMN IF NOT EXISTS dispute_reason text;

COMMENT ON COLUMN public.bookings.completion_confirmed_at IS
  'Set when the visitor confirms the visit happened. Closes the dispute window early.';
COMMENT ON COLUMN public.bookings.dispute_opened_at IS
  'Set when the visitor disputes completion. Blocks the final instalment until resolved.';

-- ----------------------------------------------------------------------------
-- The host records that the visit took place.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mark_visit_completed(
  p_booking_id uuid,
  p_actor_user_id uuid,
  p_note text DEFAULT NULL
)
RETURNS void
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
    WHERE ur.user_id = p_actor_user_id AND ur.role_code IN ('field_admin', 'super_admin')
  ) INTO v_is_admin;

  IF NOT (v_is_farmer OR v_is_admin) THEN
    RAISE EXCEPTION 'MANVASAM_FORBIDDEN: only the assigned host may record completion';
  END IF;

  IF v_booking.status NOT IN ('confirmed', 'in_progress', 'payment_pending', 'partially_paid') THEN
    RAISE EXCEPTION 'MANVASAM_COMPLETION_STATE_INVALID: a visit cannot be completed from status %', v_booking.status;
  END IF;

  IF v_booking.completed_at IS NOT NULL THEN
    -- Idempotent: recording completion twice changes nothing and notifies nobody.
    RETURN;
  END IF;

  UPDATE public.bookings
     SET status = 'completed',
         completed_at = now(),
         updated_at = now()
   WHERE id = p_booking_id;

  INSERT INTO public.audit_logs (actor_user_id, action, entity_type, entity_id, severity, metadata)
  VALUES (p_actor_user_id, 'booking.visit_completed', 'booking', p_booking_id, 'info',
          jsonb_build_object('note', p_note, 'actor_is_admin', v_is_admin));

  INSERT INTO public.notifications (recipient_user_id, booking_id, event_type, channel, title, body, action_url)
  VALUES (v_booking.tourist_user_id, p_booking_id, 'visit.completed', 'in_app',
          'Your visit is recorded as complete',
          'Booking ' || v_booking.booking_reference || ': confirm the visit, or tell us if something went wrong.',
          '/bookings/' || v_booking.booking_reference);
END;
$$;

-- ----------------------------------------------------------------------------
-- The visitor confirms the visit happened.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirm_visit_completion(
  p_booking_id uuid,
  p_actor_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
BEGIN
  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_BOOKING_NOT_FOUND: no booking %', p_booking_id;
  END IF;

  IF v_booking.tourist_user_id <> p_actor_user_id THEN
    RAISE EXCEPTION 'MANVASAM_FORBIDDEN: only the visitor on this booking can confirm it';
  END IF;

  IF v_booking.status <> 'completed' OR v_booking.completed_at IS NULL THEN
    RAISE EXCEPTION 'MANVASAM_COMPLETION_STATE_INVALID: the visit is not recorded as complete yet';
  END IF;

  IF v_booking.dispute_opened_at IS NOT NULL THEN
    RAISE EXCEPTION 'MANVASAM_DISPUTE_OPEN: this visit is under dispute';
  END IF;

  UPDATE public.bookings
     SET completion_confirmed_at = COALESCE(completion_confirmed_at, now()),
         updated_at = now()
   WHERE id = p_booking_id;

  INSERT INTO public.audit_logs (actor_user_id, action, entity_type, entity_id, severity, metadata)
  VALUES (p_actor_user_id, 'booking.completion_confirmed', 'booking', p_booking_id, 'info', '{}'::jsonb);
END;
$$;

-- ----------------------------------------------------------------------------
-- The visitor disputes completion.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.open_visit_dispute(
  p_booking_id uuid,
  p_actor_user_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_farmer_user uuid;
  v_admin record;
BEGIN
  SELECT * INTO v_booking FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MANVASAM_BOOKING_NOT_FOUND: no booking %', p_booking_id;
  END IF;

  IF v_booking.tourist_user_id <> p_actor_user_id THEN
    RAISE EXCEPTION 'MANVASAM_FORBIDDEN: only the visitor on this booking can dispute it';
  END IF;

  IF p_reason IS NULL OR length(trim(p_reason)) < 10 THEN
    RAISE EXCEPTION 'MANVASAM_DISPUTE_REASON_REQUIRED: describe what went wrong in at least 10 characters';
  END IF;

  IF v_booking.status IN ('cancelled', 'settled', 'disputed') THEN
    RAISE EXCEPTION 'MANVASAM_DISPUTE_STATE_INVALID: a dispute cannot be opened from status %', v_booking.status;
  END IF;

  UPDATE public.bookings
     SET status = 'disputed',
         dispute_opened_at = now(),
         dispute_reason = p_reason,
         updated_at = now()
   WHERE id = p_booking_id;

  INSERT INTO public.audit_logs (actor_user_id, action, entity_type, entity_id, severity, metadata)
  VALUES (p_actor_user_id, 'booking.dispute_opened', 'booking', p_booking_id, 'warning',
          jsonb_build_object('reason', p_reason));

  SELECT user_id INTO v_farmer_user FROM public.farmer_profiles WHERE id = v_booking.farmer_id;
  IF v_farmer_user IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_user_id, booking_id, event_type, channel, title, body, action_url)
    VALUES (v_farmer_user, p_booking_id, 'visit.disputed', 'in_app',
            'A visitor has raised an issue',
            'Booking ' || v_booking.booking_reference || ': settlement is paused while an administrator reviews it.',
            '/farmer/requests');
  END IF;

  FOR v_admin IN
    SELECT ur.user_id FROM public.user_roles ur
    WHERE ur.role_code IN ('field_admin', 'super_admin')
  LOOP
    INSERT INTO public.notifications (recipient_user_id, booking_id, event_type, channel, title, body, action_url)
    VALUES (v_admin.user_id, p_booking_id, 'visit.disputed', 'in_app',
            'Dispute opened on a completed visit',
            'Booking ' || v_booking.booking_reference || ' is disputed. The final instalment is paused.',
            '/admin/payments');
  END LOOP;
END;
$$;

-- Server workflows only.
REVOKE ALL ON FUNCTION public.mark_visit_completed(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_visit_completed(uuid, uuid, text) TO service_role;

REVOKE ALL ON FUNCTION public.confirm_visit_completion(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_visit_completion(uuid, uuid) TO service_role;

REVOKE ALL ON FUNCTION public.open_visit_dispute(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.open_visit_dispute(uuid, uuid, text) TO service_role;
