import assert from "node:assert/strict";
import test from "node:test";

import {
  BOOKING_STATUS_TRANSITIONS,
  buildStatusTimeline,
  canTransition,
  isStoppedStatus,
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
import {
  ASSIGNMENT_TRANSITIONS,
  availableAssignmentActions,
  canMoveAssignment,
  isAssignmentTerminal,
} from "../lib/bookings/assignment-machine";
import {
  countAwaitingHostDecision,
  countUpcomingConfirmed,
  summariseEarnings,
} from "../lib/bookings/earnings";
import type { Booking, BookingStatus } from "../types/domain";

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

function makeBooking(overrides: Partial<Booking>): Booking {
  return {
    id: "b1",
    bookingReference: "MV-TEST-1",
    touristUserId: "t1",
    villageId: "v1",
    farmerId: "f1",
    accommodationId: null,
    microCircuitId: null,
    arrivalDate: "2027-02-10",
    departureDate: "2027-02-12",
    visitorCount: 2,
    preferredLanguage: "en",
    languageAssistanceRequired: false,
    dietaryNotes: null,
    specialRequests: null,
    status: "confirmed",
    quotationStatus: "preliminary_pending_verification",
    totalAmountInr: 0,
    farmerAllocationInr: 0,
    accommodationAllocationInr: 0,
    mitraAllocationInr: 0,
    transportAllocationInr: 0,
    mealAllocationInr: 0,
    platformFeeInr: 0,
    hostDecision: "pending",
    hostDecidedAt: null,
    hostDecisionByUserId: null,
    hostDecisionMode: null,
    hostConfirmationChannel: null,
    hostDecisionNote: null,
    holdExpiresAt: null,
    completedAt: null,
    completionConfirmedAt: null,
    disputeOpenedAt: null,
    createdAt: "2027-01-01T00:00:00Z",
    updatedAt: "2027-01-01T00:00:00Z",
    ...overrides,
  };
}

test("earnings add the host share and meals, and bucket by status", () => {
  const summary = summariseEarnings([
    makeBooking({
      bookingReference: "A",
      status: "settled",
      farmerAllocationInr: 2000,
      mealAllocationInr: 200,
    }),
    makeBooking({
      bookingReference: "B",
      status: "awaiting_host_response",
      farmerAllocationInr: 1000,
      mealAllocationInr: 0,
    }),
    makeBooking({
      bookingReference: "C",
      status: "cancelled",
      farmerAllocationInr: 500,
      mealAllocationInr: 100,
    }),
  ]);

  assert.equal(summary.completedInr, 2200);
  assert.equal(summary.pendingInr, 1000);
  assert.equal(summary.voidInr, 600);
  assert.equal(summary.recordedInr, 3800);
  assert.equal(summary.lines.length, 3);
});

test("a cancelled booking is shown but never counted as earned", () => {
  const summary = summariseEarnings([
    makeBooking({ status: "cancelled", farmerAllocationInr: 5000 }),
  ]);

  assert.equal(summary.completedInr, 0);
  assert.equal(summary.pendingInr, 0);
  assert.equal(summary.voidInr, 5000);
  assert.equal(summary.lines[0].totalInr, 5000);
});

test("the decision queue counts only requests awaiting the host", () => {
  const bookings = [
    makeBooking({ bookingReference: "A", status: "awaiting_host_response" }),
    makeBooking({ bookingReference: "B", status: "awaiting_host_response" }),
    makeBooking({ bookingReference: "C", status: "confirmed" }),
  ];

  assert.equal(countAwaitingHostDecision(bookings), 2);
});

test("upcoming stays count only confirmed visits on or after today", () => {
  const bookings = [
    makeBooking({ bookingReference: "A", status: "confirmed", arrivalDate: "2027-03-01" }),
    makeBooking({ bookingReference: "B", status: "confirmed", arrivalDate: "2020-01-01" }),
    makeBooking({ bookingReference: "C", status: "cancelled", arrivalDate: "2027-03-01" }),
  ];

  assert.equal(countUpcomingConfirmed(bookings, "2027-01-01"), 1);
});

test("the visitor timeline marks earlier steps done and later ones pending", () => {
  const timeline = buildStatusTimeline("confirmed");
  const byStatus = Object.fromEntries(timeline.map((step) => [step.status, step.state]));

  assert.equal(byStatus.submitted, "done");
  assert.equal(byStatus.awaiting_host_response, "done");
  assert.equal(byStatus.confirmed, "current");
  assert.equal(byStatus.in_progress, "pending");
});

test("a cancelled booking claims no progress position", () => {
  const timeline = buildStatusTimeline("cancelled");

  assert.equal(isStoppedStatus("cancelled"), true);
  assert.equal(timeline.every((step) => step.state === "pending"), true);
});

test("a settled booking has the whole journey complete", () => {
  const timeline = buildStatusTimeline("settled");
  assert.equal(timeline.every((step) => step.state === "done" || step.state === "current"), true);
  assert.equal(timeline[timeline.length - 1].state, "current");
});

test("a Mitra can accept or decline only a pending assignment", () => {
  assert.equal(canMoveAssignment("pending", "accepted"), true);
  assert.equal(canMoveAssignment("pending", "rejected"), true);
  assert.equal(canMoveAssignment("pending", "completed"), false);
  assert.deepEqual(availableAssignmentActions("pending"), ["accepted", "rejected"]);
});

test("an accepted assignment moves to in_progress, then completed", () => {
  assert.equal(canMoveAssignment("accepted", "in_progress"), true);
  assert.equal(canMoveAssignment("in_progress", "completed"), true);
  assert.equal(canMoveAssignment("accepted", "completed"), false);
});

test("completed, rejected and reassigned assignments are terminal", () => {
  for (const status of ["completed", "rejected", "reassigned"] as const) {
    assert.equal(isAssignmentTerminal(status), true, status);
    assert.equal(ASSIGNMENT_TRANSITIONS[status].length, 0, status);
  }
});
