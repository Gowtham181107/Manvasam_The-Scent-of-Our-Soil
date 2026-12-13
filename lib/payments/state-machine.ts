/**
 * Payment and settlement state machines.
 *
 * Separate from the booking state machine on purpose: a booking can be confirmed
 * while its payment is still pending, and a payment can be paid while the visit is
 * still ahead. Each machine has one legal shape, and every transition is checked
 * server-side before a row is written.
 */

export type PaymentOrderStatus =
  | "created"
  | "pending"
  | "paid"
  | "failed"
  | "expired"
  | "cancelled";

export type SettlementMilestone = "advance" | "final";

export type SettlementStatus =
  | "eligible"
  | "queued"
  | "processing"
  | "paid"
  | "failed"
  | "reversed"
  | "on_hold";

export const PAYMENT_ORDER_TRANSITIONS: Record<PaymentOrderStatus, PaymentOrderStatus[]> = {
  created: ["pending", "paid", "failed", "expired", "cancelled"],
  pending: ["paid", "failed", "expired", "cancelled"],
  // A paid order is final. Refunds are their own record, never a status rollback.
  paid: [],
  failed: ["pending"],
  expired: ["pending"],
  cancelled: [],
};

export const SETTLEMENT_TRANSITIONS: Record<SettlementStatus, SettlementStatus[]> = {
  eligible: ["queued", "processing", "paid", "failed", "on_hold"],
  queued: ["processing", "paid", "failed", "on_hold"],
  processing: ["paid", "failed"],
  paid: ["reversed"],
  failed: ["queued", "processing", "paid"],
  reversed: [],
  // A hold is lifted by an administrator, never by a timeout.
  on_hold: ["eligible", "queued"],
};

export function canTransitionPayment(from: PaymentOrderStatus, to: PaymentOrderStatus): boolean {
  return PAYMENT_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canTransitionSettlement(from: SettlementStatus, to: SettlementStatus): boolean {
  return SETTLEMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Booking statuses in which a tourist payment may be requested. */
const PAYABLE_BOOKING_STATUSES = ["confirmed", "payment_pending", "partially_paid"] as const;

/** Booking statuses that make an existing order unpayable. */
const DEAD_BOOKING_STATUSES = ["cancelled", "disputed"] as const;

export type PaymentGuard =
  | { ok: true }
  | { ok: false; reason: PaymentGuardReason };

export type PaymentGuardReason =
  | "booking_not_payable"
  | "booking_cancelled"
  | "order_expired"
  | "order_not_payable"
  | "amount_mismatch"
  | "already_paid"
  | "not_yet_eligible"
  | "dispute_open"
  | "invalid_transition";

/**
 * May a payment order be created for this booking?
 *
 * `amountMinor` must be positive and come from the server, never from the client.
 */
export function guardCreateOrder(input: {
  bookingStatus: string;
  amountMinor: number;
  farmerId: string | null;
  existingOrderStatus?: PaymentOrderStatus | null;
}): PaymentGuard {
  if ((DEAD_BOOKING_STATUSES as readonly string[]).includes(input.bookingStatus)) {
    return { ok: false, reason: "booking_cancelled" };
  }
  if (!(PAYABLE_BOOKING_STATUSES as readonly string[]).includes(input.bookingStatus)) {
    return { ok: false, reason: "booking_not_payable" };
  }
  if (!input.farmerId) {
    return { ok: false, reason: "booking_not_payable" };
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0) {
    return { ok: false, reason: "amount_mismatch" };
  }
  if (input.existingOrderStatus === "paid") {
    return { ok: false, reason: "already_paid" };
  }
  return { ok: true };
}

/** May this verification result be applied to this order? */
export function guardVerifyPayment(input: {
  orderStatus: PaymentOrderStatus;
  orderAmountMinor: number;
  reportedAmountMinor: number;
  orderExpired: boolean;
}): PaymentGuard {
  if (input.orderStatus === "paid") return { ok: false, reason: "already_paid" };
  if (!canTransitionPayment(input.orderStatus, "paid")) {
    return { ok: false, reason: "order_not_payable" };
  }
  if (input.orderExpired) return { ok: false, reason: "order_expired" };
  if (input.reportedAmountMinor !== input.orderAmountMinor) {
    return { ok: false, reason: "amount_mismatch" };
  }
  return { ok: true };
}

/**
 * May the advance be released?
 *
 * The advance becomes eligible the moment a payment is verified — and only then.
 */
export function guardAdvanceEligibility(input: {
  paymentStatus: PaymentOrderStatus;
  existingSettlementStatus?: SettlementStatus | null;
}): PaymentGuard {
  if (input.paymentStatus !== "paid") return { ok: false, reason: "not_yet_eligible" };
  if (input.existingSettlementStatus && input.existingSettlementStatus !== "failed") {
    // Never create a second advance; a failed attempt may be retried.
    return { ok: false, reason: "invalid_transition" };
  }
  return { ok: true };
}

/** May the final instalment be released? Visit completed, no open dispute. */
export function guardFinalEligibility(input: {
  paymentStatus: PaymentOrderStatus;
  bookingStatus: string;
  visitCompletedAt: string | null;
  disputeOpen: boolean;
  existingSettlementStatus?: SettlementStatus | null;
}): PaymentGuard {
  if (input.paymentStatus !== "paid") return { ok: false, reason: "not_yet_eligible" };
  if (!input.visitCompletedAt) return { ok: false, reason: "not_yet_eligible" };
  if (!["completed", "settlement_pending", "settled"].includes(input.bookingStatus)) {
    return { ok: false, reason: "not_yet_eligible" };
  }
  if (input.disputeOpen) return { ok: false, reason: "dispute_open" };
  if (input.existingSettlementStatus && input.existingSettlementStatus !== "failed") {
    return { ok: false, reason: "invalid_transition" };
  }
  return { ok: true };
}

/** True when the dispute window has closed for a completed visit. */
export function disputeWindowClosed(
  visitCompletedAt: string | null,
  windowHours: number,
  now: Date = new Date()
): boolean {
  if (!visitCompletedAt) return false;
  const completed = new Date(visitCompletedAt).getTime();
  if (Number.isNaN(completed)) return false;
  return now.getTime() >= completed + windowHours * 60 * 60 * 1000;
}
