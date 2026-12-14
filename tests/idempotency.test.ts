import assert from "node:assert/strict";
import test from "node:test";

import {
  IDEMPOTENCY_INDEX,
  UNIQUE_VIOLATION,
  freshAttemptKey,
  idempotencyKeyFromFormId,
  isDuplicateSubmission,
} from "../lib/bookings/idempotency";
import { bookingRequestSchema } from "../features/bookings/schemas";

/**
 * The database refuses a duplicate submission with a unique index. These tests pin
 * the application's half of that contract: it must recognise *that* refusal, and
 * only that one, before it looks up and returns the request that already exists.
 */

test("a key is stable for one rendered form", () => {
  const key = idempotencyKeyFromFormId(":r1:");
  assert.equal(key, idempotencyKeyFromFormId(":r1:"));
  assert.match(key, /^bk-form-[A-Za-z0-9]+$/);
});

test("two different forms produce different keys", () => {
  assert.notEqual(idempotencyKeyFromFormId(":r1:"), idempotencyKeyFromFormId(":r2:"));
});

test("an empty or punctuation-only id still yields a usable key", () => {
  assert.equal(idempotencyKeyFromFormId(""), "bk-form-root");
  assert.equal(idempotencyKeyFromFormId(":::"), "bk-form-root");
});

test("a generated key always meets the schema minimum of 8 characters", () => {
  // Regression: `useId()` can normalise to two characters, which produced
  // `bk-r0` and failed the booking schema's min(8) before it ever reached the
  // database.
  const ids = ["", ":::", "«r0»", ":r0:", ":r1:", "a", "«R9»", ":r123:"];
  for (const id of ids) {
    const key = idempotencyKeyFromFormId(id);
    assert.ok(key.length >= 8, `key "${key}" from id "${id}" is shorter than 8`);
    assert.ok(key.length <= 64, `key "${key}" from id "${id}" is longer than 64`);
  }
});

test("a generated key passes the real booking schema", () => {
  const key = idempotencyKeyFromFormId("«r0»");

  const parsed = bookingRequestSchema.safeParse({
    villageId: "3f1c2b4a-0000-4000-8000-000000000001",
    arrivalDate: "2026-12-20",
    departureDate: "2026-12-22",
    visitorCount: "2",
    preferredLanguage: "en",
    idempotencyKey: key,
  });

  assert.equal(
    parsed.success,
    true,
    parsed.success ? "" : JSON.stringify(parsed.error.issues)
  );
});

test("the previous short key would have been rejected by the schema", () => {
  const parsed = bookingRequestSchema.safeParse({
    villageId: "3f1c2b4a-0000-4000-8000-000000000001",
    arrivalDate: "2026-12-20",
    departureDate: "2026-12-22",
    visitorCount: "2",
    preferredLanguage: "en",
    idempotencyKey: "bk-r0",
  });

  assert.equal(parsed.success, false, "the short key must not validate");
});

test("a new attempt after a successful booking uses a different key", () => {
  const formId = "«r0»";
  const first = idempotencyKeyFromFormId(`${formId}-new`);
  const retry = idempotencyKeyFromFormId(`${formId}-new`);
  const second = idempotencyKeyFromFormId(`${formId}-BK-2601-0001`);

  assert.equal(first, retry, "a retry of the same attempt must reuse its key");
  assert.notEqual(first, second, "a new attempt must not reuse the previous key");
});

test("a unique violation on the idempotency index is recognised as a duplicate", () => {
  assert.equal(
    isDuplicateSubmission(
      {
        code: UNIQUE_VIOLATION,
        message: `duplicate key value violates unique constraint "${IDEMPOTENCY_INDEX}"`,
      },
      "bk-abc"
    ),
    true
  );
});

test("a unique violation with no message still counts as a duplicate", () => {
  assert.equal(isDuplicateSubmission({ code: UNIQUE_VIOLATION, message: "" }, "bk-abc"), true);
});

test("a unique violation on a different constraint is not a duplicate submission", () => {
  assert.equal(
    isDuplicateSubmission(
      {
        code: UNIQUE_VIOLATION,
        message: 'duplicate key value violates unique constraint "bookings_booking_reference_key"',
      },
      "bk-abc"
    ),
    false
  );
});

test("a non-unique failure is never treated as a duplicate", () => {
  assert.equal(
    isDuplicateSubmission(
      { code: "P0001", message: "MANVASAM_CAPACITY_EXCEEDED: host accepts at most 6" },
      "bk-abc"
    ),
    false
  );
});

test("a submission without a key can never be de-duplicated", () => {
  assert.equal(
    isDuplicateSubmission({ code: UNIQUE_VIOLATION, message: IDEMPOTENCY_INDEX }, null),
    false
  );
  assert.equal(
    isDuplicateSubmission({ code: UNIQUE_VIOLATION, message: IDEMPOTENCY_INDEX }, ""),
    false
  );
});

test("a missing error is not a duplicate", () => {
  assert.equal(isDuplicateSubmission(null, "bk-abc"), false);
  assert.equal(isDuplicateSubmission(undefined, "bk-abc"), false);
});

test("a fresh attempt gets a different key from the cancelled one", () => {
  const original = idempotencyKeyFromFormId("«r0»");
  const fresh = freshAttemptKey(original, 1_766_000_000_000);

  assert.notEqual(fresh, original);
  assert.ok(fresh.startsWith(original), "the attempt key stays traceable to the form");
  assert.ok(fresh.length <= 64, "still inside the schema limit");
  assert.equal(freshAttemptKey(original, 1), freshAttemptKey(original, 1), "deterministic for a given time");
  assert.notEqual(freshAttemptKey(original, 1), freshAttemptKey(original, 2));
});
