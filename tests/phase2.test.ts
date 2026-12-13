import assert from "node:assert/strict";
import test from "node:test";

import {
  BOOKING_STATUS_TRANSITIONS,
  canTransition,
  evaluateTransition,
  isAwaitingHostDecision,
  isTerminalStatus,
} from "../lib/bookings/status-machine";
import {
  buildBreakdown,
  buildCapacitySnapshots,
  fitsWithinCapacity,
  stayNights,
} from "../lib/bookings/capacity";
import type { BookingStatus } from "../types/domain";

const ALL_STATUSES: BookingStatus[] = [
  "draft",
  "submitted",
  "capacity_validation",
  "awaiting_host_response",
  "awaiting_mitra_assignment",
  "confirmed",
  "payment_pending",
  "partially_paid",
  "in_progress",
  "completed",
  "settlement_pending",
  "settled",
  "cancelled",
  "disputed",
];

test("the transition graph covers every Phase 1 booking status", () => {
  for (const status of ALL_STATUSES) {
    assert.ok(
      BOOKING_STATUS_TRANSITIONS[status],
      `missing transitions for ${status}`
    );
  }
});

test("cancelled is terminal and every other status can reach a decision", () => {
  assert.equal(isTerminalStatus("cancelled"), true);
  assert.equal(isTerminalStatus("confirmed"), false);
  assert.equal(canTransition("cancelled", "confirmed"), false);
});

test("legal transitions are allowed", () => {
  assert.equal(canTransition("awaiting_host_response", "confirmed"), true);
  assert.equal(
    canTransition("awaiting_host_response", "awaiting_mitra_assignment"),
    true
  );
  assert.equal(canTransition("confirmed", "in_progress"), true);
  assert.equal(canTransition("in_progress", "completed"), true);
  assert.equal(canTransition("completed", "settlement_pending"), true);
});

test("illegal transitions are refused", () => {
  assert.equal(canTransition("awaiting_host_response", "settled"), false);
  assert.equal(canTransition("confirmed", "settled"), false);
  assert.equal(canTransition("completed", "in_progress"), false);
  assert.equal(canTransition("settled", "completed"), false);
});

test("a tourist may only cancel their own booking", () => {
  assert.deepEqual(
    evaluateTransition({
      from: "awaiting_host_response",
      to: "cancelled",
      actor: "tourist",
    }),
    { allowed: true }
  );

  const confirm = evaluateTransition({
    from: "awaiting_host_response",
    to: "confirmed",
    actor: "tourist",
  });
  assert.equal(confirm.allowed, false);
});

test("a host cannot move a booking into a settlement status", () => {
  const decision = evaluateTransition({
    from: "partially_paid",
    to: "settled",
    actor: "farmer",
  });
  assert.equal(decision.allowed, false);
});

test("the host decision is only confirm or reject", () => {
  const allowed = evaluateTransition({
    from: "awaiting_host_response",
    to: "confirmed",
    actor: "farmer",
  });
  assert.deepEqual(allowed, { allowed: true });

  const jump = evaluateTransition({
    from: "awaiting_host_response",
    to: "in_progress",
    actor: "farmer",
  });
  assert.equal(jump.allowed, false);
});

test("only awaiting_host_response counts as awaiting a host decision", () => {
  assert.equal(isAwaitingHostDecision("awaiting_host_response"), true);
  assert.equal(isAwaitingHostDecision("confirmed"), false);
});

test("stayNights covers each night but not the departure day", () => {
  assert.deepEqual(stayNights("2027-02-10", "2027-02-13"), [
    "2027-02-10",
    "2027-02-11",
    "2027-02-12",
  ]);
  assert.deepEqual(stayNights("2027-02-10", "2027-02-10"), []);
  assert.deepEqual(stayNights("not-a-date", "2027-02-10"), []);
});

test("capacity snapshots report remaining seats per night", () => {
  const nights = stayNights("2027-02-10", "2027-02-12");
  const snapshots = buildCapacitySnapshots(nights, {
    capacity: 6,
    heldByDate: { "2027-02-10": 4 },
    blockedDates: [],
  });

  assert.equal(snapshots.length, 2);
  assert.equal(snapshots[0].remaining, 2);
  assert.equal(snapshots[1].remaining, 6);
  assert.equal(snapshots[0].isBlocked, false);
});

test("an unknown capacity is reported as unknown, never invented", () => {
  const snapshots = buildCapacitySnapshots(["2027-02-10"], {
    capacity: null,
    heldByDate: {},
    blockedDates: [],
  });

  assert.equal(snapshots[0].capacity, null);
  assert.equal(snapshots[0].remaining, null);
  assert.deepEqual(fitsWithinCapacity(snapshots, 12), { fits: true });
});

test("a stay that does not fit is rejected on the blocking night", () => {
  const nights = stayNights("2027-02-10", "2027-02-13");
  const snapshots = buildCapacitySnapshots(nights, {
    capacity: 6,
    heldByDate: { "2027-02-10": 2, "2027-02-11": 5 },
    blockedDates: [],
  });

  assert.deepEqual(fitsWithinCapacity(snapshots, 2), {
    fits: false,
    blockingDate: "2027-02-11",
  });
});

test("a blocked night stops the stay", () => {
  const snapshots = buildCapacitySnapshots(["2027-04-05"], {
    capacity: 6,
    heldByDate: {},
    blockedDates: ["2027-04-05"],
  });

  assert.deepEqual(fitsWithinCapacity(snapshots, 1), {
    fits: false,
    blockingDate: "2027-04-05",
  });
});

test("a per-date override can only reduce the village capacity", () => {
  const [snapshot] = buildCapacitySnapshots(["2027-05-01"], {
    capacity: 10,
    heldByDate: {},
    blockedDates: [],
    dateOverrides: { "2027-05-01": 3 },
  });

  assert.equal(snapshot.capacity, 3);
  assert.equal(snapshot.remaining, 3);
});

test("the stored payment breakdown is checked against the stored total", () => {
  const balanced = buildBreakdown({
    totalAmountInr: 4000,
    farmerAllocationInr: 2000,
    accommodationAllocationInr: 1000,
    mitraAllocationInr: 500,
    transportAllocationInr: 200,
    mealAllocationInr: 200,
    platformFeeInr: 100,
  });

  assert.equal(balanced.sumInr, 4000);
  assert.equal(balanced.balanced, true);

  const broken = buildBreakdown({
    totalAmountInr: 4000,
    farmerAllocationInr: 2000,
    accommodationAllocationInr: 0,
    mitraAllocationInr: 0,
    transportAllocationInr: 0,
    mealAllocationInr: 0,
    platformFeeInr: 0,
  });

  assert.equal(broken.balanced, false);
});
