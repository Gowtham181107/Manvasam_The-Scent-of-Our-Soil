-- ----------------------------------------------------------------------------
-- MANVASAM Phase 2 — Migration 6
-- 202612140006_phase2_expiry_remediation.sql
--
-- Final acceptance remediation for Module 3. Three focused corrections to the
-- capacity-expiry behaviour added in migration 202612140005. Nothing from
-- Phase 1, Module 1, Module 2 or the accepted Module 3 work is redesigned; only
-- the expiry path is touched.
--
-- 1. LEGACY UNANSWERED BOOKINGS
--    Rows already in 'awaiting_host_response' when migration 005 shipped have
--    hold_expires_at = NULL, and the sweep skips NULL, so they would reserve
--    capacity for ever.
--
--    Policy adopted: every unanswered request gets the same 7-day window,
--    measured from when the visitor created it. Legacy rows are backfilled to
--    created_at + 7 days. A legacy request older than seven days is therefore
--    already expired and is released by the next sweep; nothing is released
--    early, and nothing is left without a deadline.
--
-- 2. EXPIRY FUNCTION PERMISSIONS
--    Migration 005 granted EXECUTE to authenticated with an optional village.
--    Any signed-in user could therefore pass NULL and force a global sweep that
--    cancels other people's pending bookings. A global sweep now requires an
--    administrator or a service-role session. A village-scoped sweep stays open
--    to authenticated users: it is bounded, idempotent, and only acts on
--    requests that have already expired.
--    Automatic cleanup during reservation is unaffected: reserve_booking_capacity
--    is SECURITY DEFINER and calls the sweep itself, so no direct grant is needed
--    for that path.
--
-- 3. DUPLICATE EXPIRY NOTIFICATIONS
--    The sweep wrote its own 'booking.expired' row, then updated the status,
--    which fired notify_booking_event and wrote a second, generic
--    'booking.status.cancelled' row to the visitor (and one to the host). Each
--    expiry now produces exactly one notification: the trigger recognises an
--    expiry via a transaction-local marker and stays silent, and a partial
--    unique index makes a second 'booking.expired' row impossible.
--
-- Additive: one backfill, one index, and replacements of two functions.
-- It has NOT been applied to any hosted Supabase project.
-- ----------------------------------------------------------------------------

-- ----------------------------------------------------------------------------
-- 1. Backfill the expiry window for legacy unanswered requests
-- ----------------------------------------------------------------------------
UPDATE public.bookings
   SET hold_expires_at = COALESCE(created_at, now()) + interval '7 days'
 WHERE status = 'awaiting_host_response'
   AND hold_expires_at IS NULL;

COMMENT ON COLUMN public.bookings.hold_expires_at IS
  'When an unanswered request stops reserving capacity. Set to created_at + 7 days for every unanswered request, including rows that predate migration 202612140005. Cleared once a decision is taken.';

-- ----------------------------------------------------------------------------
-- 3a. One expiry notification per booking, enforced by the database
-- ----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS notifications_booking_expired_once
  ON public.notifications (booking_id)
  WHERE event_type = 'booking.expired';

-- ----------------------------------------------------------------------------
-- 3b. The generic status trigger stays silent for an expiry
--     release_expired_capacity_holds() marks the transaction with the booking
--     id before it updates the status, so the trigger can tell an expiry from a
--     host rejection without relying on free-text matching.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.notify_booking_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_farmer_user_id uuid;
  v_body text;
  v_expiry_marker text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (
      recipient_user_id, booking_id, event_type, channel, title, body, action_url
    ) VALUES (
      NEW.tourist_user_id,
      NEW.id,
      'booking.created',
      'in_app',
      'Booking request received',
      'Your request ' || NEW.booking_reference || ' has been recorded and sent to the host for confirmation.',
      '/bookings/' || NEW.booking_reference
    );
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    -- The expiry sweep writes its own, more specific notification.
    v_expiry_marker := current_setting('manvasam.expiry_booking', true);
    IF v_expiry_marker IS NOT NULL AND v_expiry_marker = NEW.id::text THEN
      RETURN NEW;
    END IF;

    v_body := 'Booking ' || NEW.booking_reference || ' is now ' || replace(NEW.status::text, '_', ' ') || '.';

    INSERT INTO public.notifications (
      recipient_user_id, booking_id, event_type, channel, title, body, action_url
    ) VALUES (
      NEW.tourist_user_id,
      NEW.id,
      'booking.status.' || NEW.status::text,
      'in_app',
      'Booking status updated',
      v_body,
      '/bookings/' || NEW.booking_reference
    );

    IF NEW.farmer_id IS NOT NULL THEN
      SELECT user_id INTO v_farmer_user_id
        FROM public.farmer_profiles WHERE id = NEW.farmer_id;

      IF v_farmer_user_id IS NOT NULL AND v_farmer_user_id <> NEW.tourist_user_id THEN
        INSERT INTO public.notifications (
          recipient_user_id, booking_id, event_type, channel, title, body, action_url
        ) VALUES (
          v_farmer_user_id,
          NEW.id,
          'booking.status.' || NEW.status::text,
          'in_app',
          'Booking update',
          'Booking ' || NEW.booking_reference || ' is now ' || replace(NEW.status::text, '_', ' ') || '.',
          '/farmer/requests/' || NEW.booking_reference
        );
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2 + 3c. Expiry sweep with an authorisation check and idempotent notification
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_expired_capacity_holds(
  p_village_id uuid DEFAULT NULL
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_released integer := 0;
  v_booking record;
BEGIN
  -- A global sweep reaches every village and every custodian, so it is limited
  -- to administrators and to service-role sessions (auth.uid() IS NULL). A
  -- village-scoped sweep stays available to signed-in users: it is bounded,
  -- idempotent, and only ever acts on requests whose window has already passed.
  IF p_village_id IS NULL
     AND auth.uid() IS NOT NULL
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'MANVASAM_EXPIRY_UNAUTHORISED: a global expiry sweep requires an administrator; pass a village id to sweep one village'
      USING ERRCODE = 'P0001';
  END IF;

  FOR v_booking IN
    SELECT b.id, b.booking_reference, b.tourist_user_id
      FROM public.bookings b
     WHERE b.status = 'awaiting_host_response'
       AND b.hold_expires_at IS NOT NULL
       AND b.hold_expires_at < now()
       AND (p_village_id IS NULL OR b.village_id = p_village_id)
       FOR UPDATE OF b
  LOOP
    -- Tell notify_booking_event() that this status change is an expiry, so it
    -- does not add a second, generic notification.
    PERFORM set_config('manvasam.expiry_booking', v_booking.id::text, true);

    UPDATE public.bookings
       SET status = 'cancelled',
           cancellation_reason = 'Request expired without a host decision',
           cancelled_at = now()
     WHERE id = v_booking.id;

    PERFORM set_config('manvasam.expiry_booking', '', true);

    DELETE FROM public.booking_capacity_holds WHERE booking_id = v_booking.id;

    INSERT INTO public.notifications (
      recipient_user_id, booking_id, event_type, channel, title, body, action_url
    ) VALUES (
      v_booking.tourist_user_id,
      v_booking.id,
      'booking.expired',
      'in_app',
      'Request expired',
      'Booking ' || v_booking.booking_reference || ' expired because the host did not respond in time. The seats have been released.',
      '/bookings/' || v_booking.booking_reference
    )
    ON CONFLICT DO NOTHING;

    v_released := v_released + 1;
  END LOOP;

  RETURN v_released;
END;
$$;

REVOKE ALL ON FUNCTION public.release_expired_capacity_holds(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.release_expired_capacity_holds(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- End of migration 202612140006
-- ----------------------------------------------------------------------------
