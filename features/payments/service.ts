import "server-only";

import { getPaymentProvider } from "@/lib/payments/provider";
import { buildPaymentBreakdown, type PaymentBreakdown } from "@/lib/payments/policy";
import { toMinorUnits } from "@/lib/payments/money";
import {
  paymentOrderKey,
  orderReference,
  settlementKey,
} from "@/lib/payments/idempotency";
import {
  guardAdvanceEligibility,
  guardCreateOrder,
  guardVerifyPayment,
  type PaymentOrderStatus,
} from "@/lib/payments/state-machine";
import {
  findOrderForBooking,
  findSettlement,
  getActivePolicy,
  getBookingForPayment,
  insertOrder,
  insertSettlement,
  markOrderPaid,
  markOrderStatus,
  notifyUser,
  recordAudit,
  type BookingForPayment,
  type PaymentOrderRecord,
} from "./repository";

/**
 * The payment workflow.
 *
 * Every function here is server-only and assumes the caller has already been
 * authorised by the action above it. Amounts are computed here from the booking
 * row — never from the request — and each state change is guarded before it is
 * written.
 */

export type PaymentFailure =
  | { ok: false; code: string; message: string }
  | { ok: true; order: PaymentOrderRecord; breakdown: PaymentBreakdown; checkoutUrl: string | null };

function failure(code: string, message: string) {
  return { ok: false as const, code, message };
}

/** Computes what is owed from the booking row, in paise. */
export function breakdownForBooking(
  booking: BookingForPayment,
  policy: Awaited<ReturnType<typeof getActivePolicy>>
): PaymentBreakdown {
  return buildPaymentBreakdown({
    touristTotalMinor: toMinorUnits(booking.totalAmountInr.toFixed(2)),
    farmerAllocationMinor:
      booking.farmerAllocationInr > 0
        ? toMinorUnits(booking.farmerAllocationInr.toFixed(2))
        : null,
    policy,
  });
}

/**
 * Creates the tourist's payment order for a confirmed booking.
 *
 * Refuses an unapproved booking, a booking with no host, an unpriced booking, or a
 * booking that has already been paid.
 */
export async function createPaymentOrder(input: {
  bookingId: string;
  actorUserId: string;
}): Promise<PaymentFailure> {
  const booking = await getBookingForPayment(input.bookingId);
  if (!booking) return failure("not_found", "That booking does not exist.");
  if (booking.touristUserId !== input.actorUserId) {
    return failure("forbidden", "Only the visitor who made this booking can pay for it.");
  }

  const existing = await findOrderForBooking(input.bookingId);
  if (existing?.status === "paid") {
    return failure("already_paid", "This booking has already been paid.");
  }

  const policy = await getActivePolicy();
  let breakdown: PaymentBreakdown;
  try {
    breakdown = breakdownForBooking(booking, policy);
  } catch (error) {
    return failure(
      "price_not_confirmed",
      error instanceof Error ? error.message : "The price for this booking is not confirmed yet."
    );
  }

  const guard = guardCreateOrder({
    bookingStatus: booking.status,
    amountMinor: breakdown.touristTotalMinor,
    farmerId: booking.farmerId,
    existingOrderStatus: existing?.status ?? null,
  });

  if (!guard.ok) {
    const messages: Record<string, string> = {
      booking_not_payable: "This booking is not ready for payment yet.",
      booking_cancelled: "This booking was cancelled.",
      amount_mismatch: "The amount for this booking is not confirmed yet.",
      already_paid: "This booking has already been paid.",
    };
    return failure(guard.reason, messages[guard.reason] ?? "This booking cannot be paid.");
  }

  // A live order is reused rather than duplicated; the database also refuses a
  // second live order for the same booking.
  if (existing && (existing.status === "pending" || existing.status === "created")) {
    return {
      ok: true,
      order: existing,
      breakdown,
      checkoutUrl: `/pay/sandbox/${existing.providerOrderId ?? ""}`,
    };
  }

  const provider = getPaymentProvider();
  const receipt = orderReference(booking.reference, 1);

  const providerOrder = await provider.createOrder({
    amountMinor: breakdown.touristTotalMinor,
    currency: "INR",
    receipt,
    notes: { booking: booking.reference, village: booking.villageNameEn },
  });

  const order = await insertOrder({
    bookingId: booking.id,
    reference: receipt,
    provider: provider.name,
    providerOrderId: providerOrder.providerOrderId,
    amountMinor: providerOrder.amountMinor,
    idempotencyKey: paymentOrderKey(booking.id),
    expiresAt: providerOrder.expiresAt,
  });

  await recordAudit({
    actorUserId: input.actorUserId,
    action: "payment.order_created",
    entityType: "booking",
    entityId: booking.id,
    metadata: {
      order: order.reference,
      amount_minor: order.amountMinor,
      provider: provider.name,
    },
  });

  return { ok: true, order, breakdown, checkoutUrl: providerOrder.checkoutUrl };
}

/**
 * Applies a verified payment.
 *
 * The caller has already obtained an authoritative verification from the provider;
 * this function re-checks the guard, marks the order paid, records the advance the
 * farmer is now owed, and notifies both parties. It is safe to call twice: the
 * second call finds a paid order and does nothing.
 */
export async function applyVerifiedPayment(input: {
  order: PaymentOrderRecord;
  reportedAmountMinor: number;
  providerPaymentId: string;
  source: string;
  actorUserId: string | null;
}): Promise<{ ok: boolean; reason?: string }> {
  const expired = Boolean(input.order.expiresAt && new Date(input.order.expiresAt) < new Date());

  const guard = guardVerifyPayment({
    orderStatus: input.order.status as PaymentOrderStatus,
    orderAmountMinor: input.order.amountMinor,
    reportedAmountMinor: input.reportedAmountMinor,
    orderExpired: expired,
  });

  if (!guard.ok) return { ok: false, reason: guard.reason };

  await markOrderPaid({
    orderId: input.order.id,
    providerPaymentId: input.providerPaymentId,
    source: input.source,
  });

  const booking = await getBookingForPayment(input.order.bookingId);
  if (!booking) return { ok: true };

  const policy = await getActivePolicy();
  const breakdown = breakdownForBooking(booking, policy);

  // The advance obligation is created exactly once; the unique
  // (booking_id, milestone) constraint makes a replay a no-op.
  if (booking.farmerId) {
    const existingAdvance = await findSettlement(booking.id, "advance");
    const advanceGuard = guardAdvanceEligibility({
      paymentStatus: "paid",
      existingSettlementStatus: existingAdvance?.status ?? null,
    });

    if (advanceGuard.ok) {
      await insertSettlement({
        bookingId: booking.id,
        farmerId: booking.farmerId,
        paymentOrderId: input.order.id,
        milestone: "advance",
        amountMinor: breakdown.farmerAdvanceMinor,
        idempotencyKey: settlementKey(booking.id, "advance"),
        // The sandbox cannot pay a farmer, so the row is queued for a human and
        // labelled as such. It is never written as paid.
        status: "queued",
        note: "Awaiting settlement by an administrator; the configured provider has no connected accounts.",
      });
    }

    if (booking.farmerUserId) {
      await notifyUser({
        recipientUserId: booking.farmerUserId,
        bookingId: booking.id,
        eventType: "payment.verified",
        title: "The visitor has paid",
        body: `Booking ${booking.reference} is paid. Your advance is now queued for settlement.`,
        actionUrl: "/farmer/earnings",
      });
    }
  }

  await notifyUser({
    recipientUserId: booking.touristUserId,
    bookingId: booking.id,
    eventType: "payment.received",
    title: "Payment received",
    body: `We have received your payment for booking ${booking.reference}.`,
    actionUrl: `/bookings/${booking.reference}`,
  });

  await recordAudit({
    actorUserId: input.actorUserId,
    action: "payment.verified",
    entityType: "booking",
    entityId: booking.id,
    metadata: {
      order: input.order.reference,
      amount_minor: input.reportedAmountMinor,
      source: input.source,
      advance_minor: breakdown.farmerAdvanceMinor,
    },
  });

  return { ok: true };
}

/** Marks an order failed or expired without touching any settlement. */
export async function failOrder(
  order: PaymentOrderRecord,
  reason: string,
  status: PaymentOrderStatus = "failed"
): Promise<void> {
  await markOrderStatus(order.id, status, reason);
  await recordAudit({
    actorUserId: null,
    action: `payment.${status}`,
    entityType: "booking",
    entityId: order.bookingId,
    severity: "warning",
    metadata: { order: order.reference, reason },
  });
}
