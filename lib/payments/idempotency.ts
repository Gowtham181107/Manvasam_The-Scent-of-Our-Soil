/**
 * Deterministic keys for payment records.
 *
 * Every financial row carries a key derived from what it represents, so a retried
 * request cannot create a second row and a replayed webhook cannot apply twice.
 * The database enforces the same thing with unique constraints; these functions
 * make the two agree.
 */

function normalise(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
}

/** One live payment order per booking. */
export function paymentOrderKey(bookingId: string): string {
  return `po-${normalise(bookingId)}`;
}

/** One settlement row per booking per instalment — the anti-duplicate rule. */
export function settlementKey(bookingId: string, milestone: "advance" | "final"): string {
  return `st-${normalise(bookingId)}-${milestone}`;
}

/** One processed webhook per provider event id. */
export function webhookKey(provider: string, providerEventId: string): string {
  return `wh-${normalise(provider)}-${normalise(providerEventId)}`;
}

/** A human-readable reference for the tourist's receipt. */
export function orderReference(bookingReference: string, attempt: number): string {
  const suffix = String(attempt).padStart(2, "0");
  return `${bookingReference}-PAY${suffix}`;
}
