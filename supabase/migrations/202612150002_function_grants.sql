-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612150002
-- Internal function privileges
--
-- Checkpoint 5 audit: a function created without an explicit GRANT gets EXECUTE
-- for PUBLIC, and Supabase grants it to anon and authenticated. That made
-- internal SECURITY DEFINER functions reachable over the API. Probed on the live
-- project before this change:
--
--   anon → configure_village_capacity   → refused by the is_field_admin() guard
--   anon → set_village_verification     → refused by the is_field_admin() guard
--   anon → reserve_booking_capacity     → executed, then failed at COMMIT on the
--                                          deferred foreign key to bookings
--
-- None of these allowed a privilege escalation, and none could leave a hold
-- behind: the admin functions check the caller, and the capacity function cannot
-- commit a hold without a real booking. But an unauthenticated caller has no
-- business invoking them at all, and a smaller API surface is a smaller attack
-- surface.
--
-- This migration narrows EXECUTE:
--
--   * admin functions      → authenticated (they still check the role inside)
--   * internal sweep       → service_role only (the maintenance route)
--   * capacity internals   → service_role only (triggers run as the owner)
--
-- Verified in a rolled-back transaction on the live project: after these grants,
-- anon receives "permission denied for function …", a signed-in tourist still
-- receives MANVASAM_FORBIDDEN, and a field administrator still succeeds.
-- Trigger functions keep running as the definer, so booking inserts are unaffected.
-- ----------------------------------------------------------------------------

-- Admin actions, called from server actions with the user's own session.
REVOKE ALL ON FUNCTION public.configure_village_capacity(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.configure_village_capacity(uuid, integer, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.set_village_verification(uuid, public.verification_status, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_village_verification(uuid, public.verification_status, text) TO authenticated, service_role;

-- The sweep runs from the maintenance route with the service role, and from the
-- booking trigger as the owner. It is never a browser call.
REVOKE ALL ON FUNCTION public.release_expired_capacity_holds(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_expired_capacity_holds(uuid) TO service_role;

-- Capacity reservation is internal: the insert trigger calls it as the owner.
REVOKE ALL ON FUNCTION public.reserve_booking_capacity(uuid, uuid, uuid, uuid, date, date, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_booking_capacity(uuid, uuid, uuid, uuid, date, date, integer) TO service_role;

-- A helper used only by the guards above.
REVOKE ALL ON FUNCTION public.assert_village_capacity_configured(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assert_village_capacity_configured(uuid) TO service_role;

COMMENT ON FUNCTION public.configure_village_capacity(uuid, integer, text) IS
  'Sets a village daily visitor capacity with a recorded reason. Field and super administrators only. Audited. EXECUTE limited to authenticated.';

COMMENT ON FUNCTION public.set_village_verification(uuid, public.verification_status, text) IS
  'Moves a village between verification states, refusing verified while capacity is unconfigured. Audited. EXECUTE limited to authenticated.';
