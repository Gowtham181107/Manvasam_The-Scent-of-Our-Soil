import assert from "node:assert/strict";
import test from "node:test";

import {
  canConfirmBooking,
  capacityReadiness,
  evaluateNight,
  isAwaitingCapacityConfiguration,
} from "../lib/bookings/capacity-policy";

/**
 * These pin the rules the database enforces, so the interface cannot drift into
 * treating a missing capacity as unlimited. The database remains the authority;
 * this is the same rule stated where the form can read it.
 */

test("a missing capacity is unconfigured, never unlimited", () => {
  assert.equal(capacityReadiness(null), "unconfigured");
  assert.equal(capacityReadiness(undefined), "unconfigured");
  assert.equal(canConfirmBooking(null), false);
});

test("a capacity of zero or below is invalid, and cannot be confirmed against", () => {
  assert.equal(capacityReadiness(0), "invalid");
  assert.equal(capacityReadiness(-3), "invalid");
  assert.equal(canConfirmBooking(0), false);
});

test("a positive capacity is configured", () => {
  assert.equal(capacityReadiness(1), "configured");
  assert.equal(canConfirmBooking(12), true);
});

test("a night that is exactly full refuses one more visitor", () => {
  const night = { capacity: 6, held: 4, isBlocked: false };
  assert.equal(evaluateNight(night, 2, 6).ok, true);
  const verdict = evaluateNight(night, 3, 6);
  assert.equal(verdict.ok, false);
  if (!verdict.ok) assert.equal(verdict.reason, "exceeded");
});

test("a night with capacity remaining accepts the request and reports the remainder", () => {
  const verdict = evaluateNight({ capacity: 6, held: 1, isBlocked: false }, 2, 6);
  assert.equal(verdict.ok, true);
  if (verdict.ok) assert.equal(verdict.remaining, 5);
});

test("an unconfigured village reports unconfigured instead of unlimited", () => {
  const verdict = evaluateNight({ capacity: null, held: 0, isBlocked: false }, 2, null);
  assert.equal(verdict.ok, false);
  if (!verdict.ok) assert.equal(verdict.reason, "unconfigured");
});

test("a blocked night is refused before capacity is even considered", () => {
  const verdict = evaluateNight({ capacity: 10, held: 0, isBlocked: true }, 1, 10);
  assert.equal(verdict.ok, false);
  if (!verdict.ok) assert.equal(verdict.reason, "blocked");
});

test("a per-date override wins over the village capacity", () => {
  const verdict = evaluateNight({ capacity: 2, held: 2, isBlocked: false }, 1, 10);
  assert.equal(verdict.ok, false);
});

test("a stay is flagged as awaiting configuration only when every night is unset", () => {
  assert.equal(isAwaitingCapacityConfiguration(null, [{ capacity: null }, { capacity: null }]), true);
  assert.equal(isAwaitingCapacityConfiguration(null, [{ capacity: 4 }]), false);
  assert.equal(isAwaitingCapacityConfiguration(12, [{ capacity: null }]), false);
  assert.equal(isAwaitingCapacityConfiguration(null, []), false);
});
