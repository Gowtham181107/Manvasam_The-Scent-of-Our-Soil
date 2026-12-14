/**
 * Booking submission identity.
 *
 * One key per submission attempt. The database enforces it with a unique index on
 * `(tourist_user_id, idempotency_key)`, so a retried submission cannot create a
 * second request.
 *
 * The two decisions the application makes *around* that index live here, so they
 * can be tested without a database — a unique-index violation on its own proves
 * only that the row was refused, not that the visitor is shown the request that
 * already exists.
 */

/** Postgres unique violation. */
export const UNIQUE_VIOLATION = "23505";

export const IDEMPOTENCY_INDEX = "bookings_tourist_idempotency_key";

/**
 * A stable key for one rendered form.
 *
 * `useId()` is identical on the server render and after hydration, so the key a
 * form submits is the key it was rendered with: no random value, no hydration
 * mismatch, and no chance of two different attempts colliding by accident.
 */
export function idempotencyKeyFromFormId(formId: string): string {
  // `useId()` can normalise down to two characters (`«r0»` → `r0`), which made the
  // key shorter than the 8-character minimum the booking schema requires. The
  // `form` prefix is part of the key, not padding: it keeps the key at least 9
  // characters for any input, so validation and the unique index agree.
  const normalised = formId.replace(/[^a-zA-Z0-9]/g, "");
  return `bk-form-${normalised || "root"}`;
}

/**
 * True when a failed insert is the same submission arriving twice, rather than a
 * genuine refusal. Only then does the caller look up and return the booking that
 * already exists — every other failure is reported as a failure.
 */
export function isDuplicateSubmission(
  error: { code?: string | null; message?: string | null } | null | undefined,
  idempotencyKey: string | null | undefined
): boolean {
  if (!idempotencyKey) return false;
  if (!error) return false;

  if (error.code === UNIQUE_VIOLATION) {
    const message = error.message ?? "";
    // A unique violation on a different constraint is not our duplicate: the
    // booking-reference key, for example, is a different failure entirely.
    if (message.includes(IDEMPOTENCY_INDEX)) return true;
    // PostgREST occasionally returns the code with no message; only then is the
    // code itself the signal, and the caller still has to find an existing row.
    return message.length === 0;
  }

  return (error.message ?? "").includes(IDEMPOTENCY_INDEX);
}

/**
 * A fresh key for a new attempt.
 *
 * The form's key comes from the React render position, so the same page visited
 * twice produces the same key. If the earlier request under that key was
 * cancelled, the new submission is a new request, not a retry — it needs its own
 * key rather than the one that belonged to the cancelled attempt.
 */
export function freshAttemptKey(key: string, now: number = Date.now()): string {
  const suffix = now.toString(36).slice(-6);
  return `${key}-a${suffix}`;
}
