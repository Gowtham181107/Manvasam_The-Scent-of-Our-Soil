-- ----------------------------------------------------------------------------
-- MANVASAM — Migration 202612160006
-- A cancelled attempt must not block a new one
--
-- Found on the pilot: the booking form's idempotency key is derived from the React
-- render position, so a fresh visit to the same page produced the same key again.
-- The first request under that key had been cancelled, and the unique index refused
-- the new one — the visitor was shown the old reference, "Request
-- MV-20261213-VK5CPB sent to the host", while nothing new was created.
--
-- The index exists to stop a double submit creating two live requests. A cancelled
-- request is not a live request, so it should not hold the key.
-- ----------------------------------------------------------------------------

DROP INDEX IF EXISTS public.bookings_tourist_idempotency_key;

CREATE UNIQUE INDEX bookings_tourist_idempotency_key
  ON public.bookings (tourist_user_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL AND status <> 'cancelled';

COMMENT ON INDEX public.bookings_tourist_idempotency_key IS
  'One live request per idempotency key. Cancelled requests are excluded so a new attempt is not blocked by an old one.';
