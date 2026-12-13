import assert from "node:assert/strict";
import test from "node:test";

import {
  IDEMPOTENCY_INDEX,
  UNIQUE_VIOLATION,
  idempotencyKeyFromFormId,
  isDuplicateSubmission,
} from "../lib/bookings/idempotency";

/**
 * The database refuses a duplicate submission with a unique index. These tests pin
 * the application's half of that contract: it must recognise *that* refusal, and
 * only that one, before it looks up and returns the request that already exists.
 */

test("a key is stable for one rendered form", () => {
  const key = idempotencyKeyFromFormId(":r1:");
  assert.equal(key, idempotencyKeyFromFormId(":r1:"));
  assert.match(key, /^bk-[A-Za-z0-9]+$/);
});

test("two different forms produce different keys", () => {
  assert.notEqual(idempotencyKeyFromFormId(":r1:"), idempotencyKeyFromFormId(":r2:"));
});

test("an empty or punctuation-only id still yields a usable key", () => {
  assert.equal(idempotencyKeyFromFormId(""), "bk-form");
  assert.equal(idempotencyKeyFromFormId(":::"), "bk-form");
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
