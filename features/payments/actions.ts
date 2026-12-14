"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requirePortalRole } from "@/lib/rbac/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formText } from "@/lib/forms/form-data";
import { getPaymentProvider } from "@/lib/payments/provider";
import { signSandboxPayload } from "@/lib/payments/providers/sandbox";
import { findOrderByProviderOrderId, getBookingForPayment, markSettlementPaid } from "./repository";
import { applyVerifiedPayment, createPaymentOrder } from "./service";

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

  revalidatePath("/farmer/requests");
  revalidatePath(`/bookings/${booking.reference}`);
  return { successMessage: "Price confirmed. The visitor has been asked to pay." };
}

/** The visitor starts checkout. Returns the provider's hosted page. */
export async function startPaymentAction(
  _prevState: PaymentActionState,
  formData: FormData
): Promise<PaymentActionState> {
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
