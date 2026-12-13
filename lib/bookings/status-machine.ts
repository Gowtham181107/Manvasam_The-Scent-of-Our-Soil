import type { BookingStatus } from "@/types/domain";

/**
 * The booking status graph.
 *
 * This is a mirror of `public.booking_status_is_reachable()` in
 * supabase/migrations/202612140001_phase2_knowledge_consent_capacity.sql, which
 * is the authority. This copy exists so the UI can hide impossible actions and
 * so the rule is unit-testable without a database. Never treat it as the
 * enforcement point: the database rejects any transition it does not allow.
 */
export const BOOKING_STATUS_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["capacity_validation", "awaiting_host_response", "cancelled"],
  capacity_validation: ["awaiting_host_response", "cancelled"],
  awaiting_host_response: ["confirmed", "awaiting_mitra_assignment", "cancelled"],
  awaiting_mitra_assignment: ["confirmed", "cancelled"],
  confirmed: ["payment_pending", "in_progress", "cancelled"],
  payment_pending: ["partially_paid", "in_progress", "cancelled"],
  partially_paid: ["in_progress", "settlement_pending", "cancelled"],
  in_progress: ["completed", "disputed", "cancelled"],
  completed: ["settlement_pending", "disputed"],
  settlement_pending: ["settled", "disputed"],
  settled: ["disputed"],
  cancelled: [],
  disputed: ["settled", "cancelled"],
};

/** Statuses a host may move an incoming request to. */
export const HOST_DECISION_TARGETS: readonly BookingStatus[] = [
  "confirmed",
  "awaiting_mitra_assignment",
  "cancelled",
];

/** Statuses that only an administrator or a server workflow may set. */
export const ADMIN_ONLY_STATUSES: readonly BookingStatus[] = [
  "payment_pending",
  "partially_paid",
  "settlement_pending",
  "settled",
];

export function canTransition(
  from: BookingStatus,
  to: BookingStatus
): boolean {
  return BOOKING_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isTerminalStatus(status: BookingStatus): boolean {
  return BOOKING_STATUS_TRANSITIONS[status]?.length === 0;
}

/**
 * True when the host still has to act on this booking. Used to show the
 * accept/reject controls and to decide whether a cancellation is the tourist's
 * own withdrawal rather than a host decision.
 */
export function isAwaitingHostDecision(status: BookingStatus): boolean {
  return status === "awaiting_host_response";
}

export interface TransitionRequest {
  from: BookingStatus;
  to: BookingStatus;
  actor: "tourist" | "farmer" | "mitra" | "admin" | "system";
}

export type TransitionDecision =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * Client-side pre-check only. Mirrors the guards in the database closely enough
 * to explain a refusal before the request is sent.
 */
export function evaluateTransition({
  from,
  to,
  actor,
}: TransitionRequest): TransitionDecision {
  if (from === to) {
    return { allowed: true };
  }

  if (!canTransition(from, to)) {
    return {
      allowed: false,
      reason: `A booking cannot move from ${from} to ${to}.`,
    };
  }

  if (actor === "tourist") {
    if (to !== "cancelled") {
      return {
        allowed: false,
        reason: "A tourist can only cancel their own booking.",
      };
    }
    return { allowed: true };
  }

  if (actor === "farmer" || actor === "mitra") {
    if (ADMIN_ONLY_STATUSES.includes(to)) {
      return {
        allowed: false,
        reason: "Payment and settlement statuses require administrator verification.",
      };
    }
    if (from === "awaiting_host_response" && !HOST_DECISION_TARGETS.includes(to)) {
      return {
        allowed: false,
        reason: "The host decision may only confirm or reject the request.",
      };
    }
  }

  return { allowed: true };
}

/** The visitor-facing journey, in order. Dispute and payment stages are folded in. */
export const BOOKING_JOURNEY: readonly BookingStatus[] = [
  "submitted",
  "awaiting_host_response",
  "confirmed",
  "payment_pending",
  "in_progress",
  "completed",
  "settlement_pending",
  "settled",
];

export type TimelineState = "done" | "current" | "pending" | "stopped";

export interface TimelineStep {
  status: BookingStatus;
  state: TimelineState;
}

/**
 * Where the booking sits on the visitor-facing journey. A cancelled or disputed
 * booking stops at the step it reached rather than showing a fake progression.
 */
export function isStoppedStatus(status: BookingStatus): boolean {
  return status === "cancelled" || status === "disputed";
}

export function buildStatusTimeline(status: BookingStatus): TimelineStep[] {
  // A cancelled or disputed booking has no reliable "reached" step: the row
  // stores the current status, not its history. Claiming a progress position
  // would be inventing one, so every step is reported as pending and the page
  // shows an explicit stopped banner instead.
  if (isStoppedStatus(status)) {
    return BOOKING_JOURNEY.map((step) => ({ status: step, state: "pending" }));
  }

  const index = BOOKING_JOURNEY.indexOf(status);

  return BOOKING_JOURNEY.map((step, position) => {
    if (index === -1) {
      // Statuses outside the journey (draft, capacity_validation, awaiting
      // mitra) are shown as "current" at the step they belong to.
      const anchor =
        status === "draft" || status === "capacity_validation"
          ? 0
          : status === "awaiting_mitra_assignment"
            ? BOOKING_JOURNEY.indexOf("awaiting_host_response") + 1
            : 0;
      return {
        status: step,
        state:
          position < anchor ? "done" : position === anchor ? "current" : "pending",
      };
    }

    if (position < index) return { status: step, state: "done" };
    if (position === index) return { status: step, state: "current" };
    return { status: step, state: "pending" };
  });
}
