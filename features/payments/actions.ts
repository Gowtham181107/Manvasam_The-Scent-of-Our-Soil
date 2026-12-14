"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requirePortalRole } from "@/lib/rbac/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formText } from "@/lib/forms/form-data";
import { getPaymentProvider } from "@/lib/payments/provider";
import { signSandboxPayload } from "@/lib/payments/providers/sandbox";
import {
  findOrderByProviderOrderId,
  getBookingForPayment,
  markSettlementPaid,
  paymentSchemaReady,
  setBookingStatus,
} from "./repository";

const SCHEMA_MISSING =
  "Payments are not set up on this deployment yet: apply migrations 202612160001 to 202612160004, then try again.";
import { applyVerifiedPayment, createPaymentOrder, quoteBookingOnAcceptance, releaseFinalSettlement } from "./service";
import { formatMinorUnits } from "@/lib/payments/money";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Payment actions.
 *
 * Each one authorises the caller first, then delegates to the service. Amounts are
 * never taken from the form: the server reads the booking row and computes them.
 */

export interface PaymentActionState {
  error?: string;
  successMessage?: string;
  checkoutUrl?: string;
}

const ADMIN_ROLES = ["field_admin", "super_admin"] as const;

/**
 * The host confirms the agreed total and their own share.
 *
 * Runs through the service-role RPC because `guard_booking_updates` refuses every
 * non-administrator change to a financial column — the check happens here, in the
 * action, against the booking's own farmer.
 */
export async function confirmPriceAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  if (!(await paymentSchemaReady())) return { error: SCHEMA_MISSING };

  const ctx = await requirePortalRole(["farmer", "host", ...ADMIN_ROLES], "/farmer/requests");

  const bookingId = formText(formData, "bookingId");
  const total = Number(formText(formData, "totalInr"));
  const farmerShare = Number(formText(formData, "farmerShareInr"));
  const note = formText(formData, "note") ?? null;

  if (!bookingId) return { error: "Missing booking." };
  if (!Number.isFinite(total) || total <= 0) return { error: "Enter a total greater than zero." };
  if (!Number.isFinite(farmerShare) || farmerShare <= 0) {
    return { error: "Enter the host share, greater than zero." };
  }
  if (farmerShare > total) return { error: "The host share cannot exceed the total." };

  const booking = await getBookingForPayment(bookingId);
  if (!booking) return { error: "That booking does not exist." };

  const isAdmin = ADMIN_ROLES.some((role) => ctx.activeRoles.includes(role));
  if (!isAdmin && booking.farmerUserId !== ctx.userId) {
    return { error: "Only the assigned host can confirm this price." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "The database is not configured." };

  const { error } = await supabase.rpc("confirm_booking_price", {
    p_booking_id: bookingId,
    p_actor_user_id: ctx.userId,
    p_total_inr: total,
    p_farmer_allocation_inr: farmerShare,
    p_note: note,
  });

  if (error) {
    if (error.message.includes("MANVASAM_PRICE_LOCKED")) {
      return { error: "The visitor has already paid, so the price is locked." };
    }
    if (error.message.includes("MANVASAM_PRICE_STATE_INVALID")) {
      return { error: "A price can only be confirmed on an approved booking." };
    }
    if (error.message.includes("MANVASAM_PRICE_INVALID")) {
      return { error: error.message.split("MANVASAM_PRICE_INVALID:").pop()?.trim() ?? "Invalid amount." };
    }
    return { error: "The price could not be saved." };
  }

  // The price is now known, so the booking is awaiting payment. Server-owned: the
  // update runs with the service role, which the status guard permits.
  await setBookingStatus({
    bookingId,
    status: "payment_pending",
    allowedFrom: ["confirmed"],
  });

  revalidatePath("/farmer/requests");
  revalidatePath(`/bookings/${booking.reference}`);
  return { successMessage: "Price confirmed. The visitor has been asked to pay." };
}

/** The visitor starts checkout. Returns the provider's hosted page. */
export async function startPaymentAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  if (!(await paymentSchemaReady())) return { error: SCHEMA_MISSING };

  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    "/bookings"
  );

  const bookingId = formText(formData, "bookingId");
  if (!bookingId) return { error: "Missing booking." };

  const result = await createPaymentOrder({ bookingId, actorUserId: ctx.userId });

  if (!result.ok) return { error: result.message };

  if (!result.checkoutUrl) {
    return { error: "The payment provider did not return a checkout page." };
  }

  redirect(result.checkoutUrl);
}

/**
 * Sandbox checkout completion.
 *
 * This is a simulation and says so on the page. It builds the same signed payload
 * the provider would send, verifies it through the provider interface, and applies
 * the result through the same code path a real webhook uses — so the verification
 * logic is exercised rather than bypassed.
 */
export async function completeSandboxPaymentAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    "/bookings"
  );

  const providerOrderId = formText(formData, "providerOrderId");
  if (!providerOrderId) return { error: "Missing order." };

  const order = await findOrderByProviderOrderId(providerOrderId);
  if (!order) return { error: "That payment order does not exist." };

  const booking = await getBookingForPayment(order.bookingId);
  if (!booking || booking.touristUserId !== ctx.userId) {
    return { error: "Only the visitor who made this booking can pay for it." };
  }

  const secret = process.env.PAYMENT_SANDBOX_SECRET;
  if (!secret) return { error: "Payments are not configured on this deployment." };

  const provider = getPaymentProvider();
  const providerPaymentId = `sbx_pay_${order.amountMinor}_${order.id.slice(0, 8)}`;
  const signature = signSandboxPayload(`${providerOrderId}:${providerPaymentId}`, secret);

  const verified = await provider.verifyPayment({
    providerOrderId,
    providerPaymentId,
    signature,
  });

  if (!verified.verified) {
    return { error: "The sandbox signature did not verify. Nothing was charged." };
  }

  const applied = await applyVerifiedPayment({
    order,
    reportedAmountMinor: verified.amountMinor,
    providerPaymentId,
    source: "sandbox_checkout",
    actorUserId: ctx.userId,
  });

  if (!applied.ok) {
    return { error: `The payment could not be applied (${applied.reason ?? "unknown"}).` };
  }

  revalidatePath("/bookings");
  revalidatePath(`/bookings/${booking.reference}`);
  redirect(`/bookings/${booking.reference}?paid=1`);
}

/**
 * Records that an administrator has transferred a farmer's instalment.
 *
 * The provider cannot pay a beneficiary, so this is the manual settlement step the
 * operations runbook describes. It refuses to record a payment twice and writes an
 * audit row naming the transfer reference.
 */
export async function markSettlementPaidAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const ctx = await requirePortalRole([...ADMIN_ROLES], "/admin/payments");

  const settlementId = formText(formData, "settlementId");
  const reference = (formText(formData, "providerReference") ?? "").trim();

  if (!settlementId) return { error: "Missing settlement." };
  if (reference.length < 4) {
    return { error: "Record the transfer reference (UTR or bank reference), at least 4 characters." };
  }

  const result = await markSettlementPaid({
    settlementId,
    providerReference: reference,
    actorUserId: ctx.userId,
  });

  if (!result.ok) return { error: result.message };

  revalidatePath("/admin/payments");
  revalidatePath("/farmer/earnings");
  return { successMessage: "Settlement recorded as paid." };
}

/** The host records that the visit happened. */
export async function markVisitCompletedAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const ctx = await requirePortalRole(["farmer", "host", ...ADMIN_ROLES], "/farmer/requests");
  const bookingId = formText(formData, "bookingId");
  const note = formText(formData, "note") ?? null;

  if (!bookingId) return { error: "Missing booking." };

  const booking = await getBookingForPayment(bookingId);
  if (!booking) return { error: "That booking does not exist." };

  const isAdmin = ADMIN_ROLES.some((role) => ctx.activeRoles.includes(role));
  if (!isAdmin && booking.farmerUserId !== ctx.userId) {
    return { error: "Only the assigned host can record this visit." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.rpc("mark_visit_completed", {
    p_booking_id: bookingId,
    p_actor_user_id: ctx.userId,
    p_note: note,
  });

  if (error) {
    if (error.message.includes("MANVASAM_COMPLETION_STATE_INVALID")) {
      return { error: "This booking cannot be marked complete from its current status." };
    }
    return { error: "The completion could not be recorded." };
  }

  revalidatePath("/farmer/requests");
  revalidatePath(`/bookings/${booking.reference}`);
  return { successMessage: "Visit recorded as complete. The visitor has been asked to confirm." };
}

/** The visitor confirms the visit happened, closing the dispute window early. */
export async function confirmCompletionAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    "/bookings"
  );
  const bookingId = formText(formData, "bookingId");
  if (!bookingId) return { error: "Missing booking." };

  const booking = await getBookingForPayment(bookingId);
  if (!booking) return { error: "That booking does not exist." };
  if (booking.touristUserId !== ctx.userId) {
    return { error: "Only the visitor on this booking can confirm it." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.rpc("confirm_visit_completion", {
    p_booking_id: bookingId,
    p_actor_user_id: ctx.userId,
  });

  if (error) return { error: "The confirmation could not be recorded." };

  revalidatePath(`/bookings/${booking.reference}`);
  return { successMessage: "Thank you — the visit is confirmed." };
}

/** The visitor raises an issue, which pauses the final instalment. */
export async function openDisputeAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    "/bookings"
  );
  const bookingId = formText(formData, "bookingId");
  const reason = (formText(formData, "reason") ?? "").trim();

  if (!bookingId) return { error: "Missing booking." };
  if (reason.length < 10) return { error: "Describe what went wrong in at least 10 characters." };

  const booking = await getBookingForPayment(bookingId);
  if (!booking) return { error: "That booking does not exist." };
  if (booking.touristUserId !== ctx.userId) {
    return { error: "Only the visitor on this booking can raise an issue." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin.rpc("open_visit_dispute", {
    p_booking_id: bookingId,
    p_actor_user_id: ctx.userId,
    p_reason: reason,
  });

  if (error) {
    if (error.message.includes("MANVASAM_DISPUTE_REASON_REQUIRED")) {
      return { error: "Describe what went wrong in at least 10 characters." };
    }
    return { error: "The issue could not be recorded." };
  }

  revalidatePath(`/bookings/${booking.reference}`);
  revalidatePath("/admin/payments");
  return { successMessage: "Your issue has been recorded. Settlement is paused while it is reviewed." };
}

/** An administrator releases the final instalment, with an optional window override. */
export async function releaseFinalSettlementAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  const ctx = await requirePortalRole([...ADMIN_ROLES], "/admin/payments");
  const bookingId = formText(formData, "bookingId");
  const override = formText(formData, "overrideWindow") === "on";

  if (!bookingId) return { error: "Missing booking." };

  const result = await releaseFinalSettlement({
    bookingId,
    actorUserId: ctx.userId,
    overrideWindow: override,
  });

  if (!result.ok) {
    const messages: Record<string, string> = {
      not_found: "That booking does not exist.",
      dispute_open: "A dispute is open, so the final instalment stays paused.",
      not_yet_eligible: "The payment is not verified, or the visit is not complete yet.",
      dispute_window_open: "The dispute window has not closed. Override it deliberately if you mean to.",
      invalid_transition: "The final instalment has already been raised.",
      no_host: "This booking has no host recorded.",
    };
    return { error: messages[result.reason] ?? "The final instalment could not be released." };
  }

  revalidatePath("/admin/payments");
  revalidatePath("/farmer/earnings");
  return { successMessage: "Final instalment queued for settlement." };
}

/**
 * Prices an already-accepted booking.
 *
 * Quotes are applied when a host accepts, but a booking accepted before the rate
 * card existed has no amount. This lets the host (or an administrator) ask for the
 * platform quote on it, so no accepted booking is stranded without a price.
 */
export async function quoteBookingAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
  if (!(await paymentSchemaReady())) return { error: SCHEMA_MISSING };

  const ctx = await requirePortalRole(["farmer", "host", ...ADMIN_ROLES], "/farmer/requests");
  const bookingId = formText(formData, "bookingId");
  if (!bookingId) return { error: "Missing booking." };

  const booking = await getBookingForPayment(bookingId);
  if (!booking) return { error: "That booking does not exist." };

  const isAdmin = ADMIN_ROLES.some((role) => ctx.activeRoles.includes(role));
  if (!isAdmin && booking.farmerUserId !== ctx.userId) {
    return { error: "Only the assigned host can price this booking." };
  }
  if (booking.totalAmountInr > 0) {
    return { error: "This booking is already priced." };
  }

  const outcome = await quoteBookingOnAcceptance({ bookingId, actorUserId: ctx.userId });

  if (!outcome.ok) {
    return {
      error:
        outcome.reason === "rate_card_missing"
          ? "This deployment has no rate card yet. Apply migration 202612160005_platform_rate_card, then try again."
          : "Nothing on this request can be priced yet. Add an experience or a stay, then try again.",
    };
  }

  revalidatePath("/farmer/requests");
  revalidatePath(`/bookings/${booking.reference}`);
  return {
    successMessage: `Quoted at ${formatMinorUnits(outcome.totalMinor)}. Your share is ${formatMinorUnits(outcome.hostPayoutMinor)}.`,
  };
}
