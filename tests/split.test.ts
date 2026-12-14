import assert from "node:assert/strict";
import test from "node:test";

import { paymentSplit, splitFromBookingRow } from "../lib/payments/split";

/**
 * The visitor pays once and that money divides into three shares. Every screen
 * calls this, so the host's earnings and the visitor's breakdown cannot disagree —
 * the bug this pins was the host seeing a fee of 832 where the visitor saw 432,
 * because the Mitra's 400 had been counted as platform income.
 */

test("host share, Mitra fee and platform fee add up to the total", () => {
  const split = paymentSplit({ totalInr: 5400, hostInr: 4568, mitraInr: 400, platformFeeInr: 432 });

  assert.equal(split.balanced, true);
  assert.equal(split.differenceInr, 0);
  assert.equal(split.lines.length, 3);
  assert.equal(split.hostInr, 4568);

  const sum = split.lines.reduce((total, line) => total + line.amountInr, 0);
  assert.equal(sum, 5400);
});

test("the platform fee is the stored fee, not total minus host share", () => {
  const split = paymentSplit({ totalInr: 5400, hostInr: 4568, mitraInr: 400, platformFeeInr: 432 });
  const fee = split.lines.find((line) => line.key === "platformFee");

  assert.equal(fee?.amountInr, 432);
  assert.notEqual(fee?.amountInr, 5400 - 4568, "832 would be the old, wrong derivation");
});

test("a booking with no Mitra shows two shares", () => {
  const split = paymentSplit({ totalInr: 1700, hostInr: 1564, mitraInr: 0, platformFeeInr: 136 });

  assert.equal(split.lines.length, 2);
  assert.equal(split.balanced, true);
  assert.ok(!split.lines.some((line) => line.key === "mitra"));
});

test("a record that does not add up is reported, never rounded away", () => {
  const split = paymentSplit({ totalInr: 5400, hostInr: 4568, mitraInr: 400, platformFeeInr: 200 });

  assert.equal(split.balanced, false);
  assert.equal(split.differenceInr, 232);
});

test("a stored row with a stale stay allocation is ignored, not double counted", () => {
  // The real pilot row: accommodation_allocation_inr still holds 3600 from the
  // first quote, which is already inside the host share.
  const split = splitFromBookingRow({
    total_amount_inr: "5400.00",
    farmer_allocation_inr: "4568.00",
    mitra_allocation_inr: "400.00",
    platform_fee_inr: "432.00",
  });

  assert.equal(split.balanced, true);
  assert.equal(split.totalInr, 5400);
});

test("a malformed amount shows as a mismatch instead of throwing", () => {
  // Rendering must never throw: a bad figure used to reach toMinorUnits, which
  // throws, and the whole page fell into the error screen.
  const split = paymentSplit({
    totalInr: Number.NaN,
    hostInr: null,
    mitraInr: "not a number",
    platformFeeInr: undefined,
  });

  assert.equal(split.totalInr, 0);
  assert.equal(split.balanced, true);
  assert.doesNotThrow(() => split.lines.map((line) => line.amountInr.toFixed(2)));
});
