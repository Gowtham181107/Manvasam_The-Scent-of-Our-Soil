import "server-only";

import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { PaymentPolicy } from "@/lib/payments/policy";
import { DEFAULT_POLICY } from "@/lib/payments/policy";
import type {
  PaymentOrderStatus,
  SettlementMilestone,
  SettlementStatus,
} from "@/lib/payments/state-machine";

/**
 * Payment persistence.
 *
 * Reads use the caller's session so RLS decides what they may see. Writes use the
 * service-role client, because the financial tables deliberately have no INSERT or
 * UPDATE policy: a browser session cannot create a payment, mark one paid, or move
 * a settlement. Every write below is called from a server action that has already
 * checked the caller's role.
 */

export interface BookingForPayment {
  id: string;
  reference: string;
  status: string;
  touristUserId: string;
  farmerId: string | null;
  farmerUserId: string | null;
  totalAmountInr: number;
  farmerAllocationInr: number;
  arrivalDate: string;
  departureDate: string;
  visitorCount: number;
  villageNameEn: string;
}

export interface PaymentOrderRecord {
  id: string;
  bookingId: string;
  reference: string;
  provider: string;
  providerOrderId: string | null;
  amountMinor: number;
  currency: string;
  status: PaymentOrderStatus;
  expiresAt: string | null;
  paidAt: string | null;
  providerPaymentId: string | null;
}

export interface SettlementRecord {
  id: string;
  bookingId: string;
  farmerId: string;
  milestone: SettlementMilestone;
  amountMinor: number;
  status: SettlementStatus;
  providerReference: string | null;
}

type OrderRow = Database["public"]["Tables"]["payment_orders"]["Row"];
type LedgerRow = Database["public"]["Tables"]["farmer_settlement_ledger"]["Row"];

function mapOrder(row: OrderRow): PaymentOrderRecord {
  return {
    id: row.id,
    bookingId: row.booking_id,
    reference: row.order_reference,
    provider: row.provider,
    providerOrderId: row.provider_order_id,
    amountMinor: Number(row.amount_minor),
    currency: row.currency,
    status: row.status,
    expiresAt: row.expires_at,
    paidAt: row.paid_at,
    providerPaymentId: row.provider_payment_id,
  };
}

function mapSettlement(row: LedgerRow): SettlementRecord {
  return {
    id: row.id,
    bookingId: row.booking_id,
    farmerId: row.farmer_id,
    milestone: row.milestone,
    amountMinor: Number(row.amount_minor),
    status: row.status,
    providerReference: row.provider_reference,
  };
}

/** The active policy row, or the documented default if none is configured. */
export async function getActivePolicy(): Promise<PaymentPolicy> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return DEFAULT_POLICY;

  const { data } = await supabase
    .from("platform_payment_policies")
    .select("platform_fee_pct, farmer_advance_pct, farmer_final_pct, dispute_window_hours")
    .eq("is_active", true)
    .is("village_id", null)
    .maybeSingle();

  if (!data) return DEFAULT_POLICY;

  return {
    platformFeePct: Number(data.platform_fee_pct),
    farmerAdvancePct: Number(data.farmer_advance_pct ?? DEFAULT_POLICY.farmerAdvancePct),
    farmerFinalPct: Number(data.farmer_final_pct ?? DEFAULT_POLICY.farmerFinalPct),
    disputeWindowHours: Number(data.dispute_window_hours ?? DEFAULT_POLICY.disputeWindowHours),
  };
}

/** Booking facts a payment needs, read with the caller's own session. */
export async function getBookingForPayment(bookingId: string): Promise<BookingForPayment | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("bookings")
    .select(
      "id, booking_reference, status, tourist_user_id, farmer_id, total_amount_inr, farmer_allocation_inr, arrival_date, departure_date, visitor_count, villages(name_en)"
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (!data) return null;

  let farmerUserId: string | null = null;
  if (data.farmer_id) {
    const { data: farmer } = await supabase
      .from("farmer_profiles")
      .select("user_id")
      .eq("id", data.farmer_id)
      .maybeSingle();
    farmerUserId = farmer?.user_id ?? null;
  }

  const village = data.villages as unknown as { name_en: string } | null;

  return {
    id: data.id,
    reference: data.booking_reference,
    status: data.status,
    touristUserId: data.tourist_user_id,
    farmerId: data.farmer_id,
    farmerUserId,
    totalAmountInr: Number(data.total_amount_inr),
    farmerAllocationInr: Number(data.farmer_allocation_inr),
    arrivalDate: data.arrival_date,
    departureDate: data.departure_date,
    visitorCount: data.visitor_count,
    villageNameEn: village?.name_en ?? "",
  };
}

/** The live or paid order for a booking, if any. */
export async function findOrderForBooking(bookingId: string): Promise<PaymentOrderRecord | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("payment_orders")
    .select("*")
    .eq("booking_id", bookingId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data ? mapOrder(data) : null;
}

export async function findOrderByProviderOrderId(
  providerOrderId: string
): Promise<PaymentOrderRecord | null> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("payment_orders")
    .select("*")
    .eq("provider_order_id", providerOrderId)
    .maybeSingle();

  return data ? mapOrder(data) : null;
}

export async function insertOrder(input: {
  bookingId: string;
  reference: string;
  provider: string;
  providerOrderId: string;
  amountMinor: number;
  idempotencyKey: string;
  expiresAt: string | null;
}): Promise<PaymentOrderRecord> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("payment_orders")
    .insert({
      booking_id: input.bookingId,
      order_reference: input.reference,
      provider: input.provider,
      provider_order_id: input.providerOrderId,
      amount_minor: input.amountMinor,
      currency: "INR",
      status: "pending",
      idempotency_key: input.idempotencyKey,
      expires_at: input.expiresAt,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Could not record the payment order: ${error?.message ?? "unknown"}`);
  }

  return mapOrder(data);
}

export async function markOrderPaid(input: {
  orderId: string;
  providerPaymentId: string;
  source: string;
}): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("payment_orders")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      verified_at: new Date().toISOString(),
      verification_source: input.source,
      provider_payment_id: input.providerPaymentId,
    })
    .eq("id", input.orderId)
    .neq("status", "paid");

  if (error) throw new Error(`Could not mark the order paid: ${error.message}`);
}

export async function markOrderStatus(
  orderId: string,
  status: PaymentOrderStatus,
  failureReason?: string
): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin
    .from("payment_orders")
    .update({ status, failure_reason: failureReason ?? null })
    .eq("id", orderId);
}

/** Insert a settlement row; the unique (booking_id, milestone) makes a repeat a no-op. */
export async function insertSettlement(input: {
  bookingId: string;
  farmerId: string;
  paymentOrderId: string;
  milestone: SettlementMilestone;
  amountMinor: number;
  idempotencyKey: string;
  status: SettlementStatus;
  providerReference?: string | null;
  note?: string | null;
}): Promise<SettlementRecord | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("farmer_settlement_ledger")
    .insert({
      booking_id: input.bookingId,
      farmer_id: input.farmerId,
      payment_order_id: input.paymentOrderId,
      milestone: input.milestone,
      amount_minor: input.amountMinor,
      currency: "INR",
      status: input.status,
      idempotency_key: input.idempotencyKey,
      provider_reference: input.providerReference ?? null,
      metadata: input.note ? { note: input.note } : {},
    })
    .select("*")
    .single();

  // 23505 = the row already exists for this milestone, which is the intended
  // outcome of a retry, not a failure.
  if (error) {
    if (error.code === "23505") return null;
    throw new Error(`Could not record the settlement: ${error.message}`);
  }

  return data ? mapSettlement(data) : null;
}

export async function findSettlement(
  bookingId: string,
  milestone: SettlementMilestone
): Promise<SettlementRecord | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("farmer_settlement_ledger")
    .select("*")
    .eq("booking_id", bookingId)
    .eq("milestone", milestone)
    .maybeSingle();

  return data ? mapSettlement(data) : null;
}

export async function listSettlementsForFarmer(): Promise<SettlementRecord[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("farmer_settlement_ledger")
    .select("*")
    .order("created_at", { ascending: false });

  return (data ?? []).map(mapSettlement);
}

export async function listPaymentOrdersForBooking(
  bookingId: string
): Promise<PaymentOrderRecord[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("payment_orders")
    .select("*")
    .eq("booking_id", bookingId)
    .order("created_at", { ascending: false });

  return (data ?? []).map(mapOrder);
}

/** Record a webhook delivery. Returns false when it has already been seen. */
export async function recordWebhookEvent(input: {
  provider: string;
  eventId: string;
  eventType: string;
  signatureVerified: boolean;
  payload: unknown;
}): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("payment_webhook_events").insert({
    provider: input.provider,
    provider_event_id: input.eventId,
    event_type: input.eventType,
    signature_verified: input.signatureVerified,
    payload: input.payload as never,
  });

  if (!error) return true;
  if (error.code === "23505") return false;
  throw new Error(`Could not record the webhook event: ${error.message}`);
}

export async function markWebhookProcessed(
  provider: string,
  eventId: string,
  outcome: string,
  errorMessage?: string
): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin
    .from("payment_webhook_events")
    .update({
      processed_at: new Date().toISOString(),
      outcome,
      error: errorMessage ?? null,
    })
    .eq("provider", provider)
    .eq("provider_event_id", eventId);
}

/** In-app notification, written by the server because the event has no trigger. */
export async function notifyUser(input: {
  recipientUserId: string;
  bookingId: string | null;
  eventType: string;
  title: string;
  body: string;
  actionUrl: string | null;
}): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin.from("notifications").insert({
    recipient_user_id: input.recipientUserId,
    booking_id: input.bookingId,
    event_type: input.eventType,
    channel: "in_app",
    title: input.title,
    body: input.body,
    action_url: input.actionUrl,
  });
}

/** Server-only audit trail entry for a financial state change. */
export async function recordAudit(input: {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  severity?: "info" | "warning" | "critical";
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin.from("audit_logs").insert({
    actor_user_id: input.actorUserId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    severity: input.severity ?? "info",
    metadata: (input.metadata ?? {}) as never,
  });
}
