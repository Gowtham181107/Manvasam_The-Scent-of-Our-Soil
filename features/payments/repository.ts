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
  completedAt: string | null;
  completionConfirmedAt: string | null;
  disputeOpenedAt: string | null;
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

/**
 * True when the payment migrations have been applied to this database.
 *
 * Without this check a missing table or column surfaces as "that booking does not
 * exist", because the query fails rather than returning a row. That message sent a
 * host looking for a booking that was right in front of them.
 */
export async function paymentSchemaReady(): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;

  const { error } = await supabase.from("payment_orders").select("id").limit(1);
  return !error;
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

  const { data, error } = await supabase
    .from("bookings")
    .select(
      "id, booking_reference, status, tourist_user_id, farmer_id, total_amount_inr, farmer_allocation_inr, arrival_date, departure_date, visitor_count, completed_at, completion_confirmed_at, dispute_opened_at, villages(name_en)"
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (error) {
    console.error("[payments] booking read failed:", error.message);
    return null;
  }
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
    completedAt: data.completed_at ?? null,
    completionConfirmedAt: data.completion_confirmed_at ?? null,
    disputeOpenedAt: data.dispute_opened_at ?? null,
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

export interface SettlementWithBooking extends SettlementRecord {
  bookingReference: string;
  arrivalDate: string;
  departureDate: string;
  villageNameEn: string;
  note: string | null;
  eligibleAt: string;
  paidAt: string | null;
}

async function attachBookings(
  rows: LedgerRow[]
): Promise<SettlementWithBooking[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase || rows.length === 0) return [];

  const bookingIds = [...new Set(rows.map((row) => row.booking_id))];
  const { data: bookings } = await supabase
    .from("bookings")
    .select("id, booking_reference, arrival_date, departure_date, villages(name_en)")
    .in("id", bookingIds);

  const byId = new Map(
    (bookings ?? []).map((booking) => {
      const village = booking.villages as unknown as { name_en: string } | null;
      return [
        booking.id,
        {
          reference: booking.booking_reference,
          arrival: booking.arrival_date,
          departure: booking.departure_date,
          village: village?.name_en ?? "",
        },
      ];
    })
  );

  return rows.map((row) => {
    const booking = byId.get(row.booking_id);
    const note = (row.metadata as { note?: string } | null)?.note ?? null;
    return {
      ...mapSettlement(row),
      bookingReference: booking?.reference ?? "—",
      arrivalDate: booking?.arrival ?? "",
      departureDate: booking?.departure ?? "",
      villageNameEn: booking?.village ?? "",
      note,
      eligibleAt: row.eligible_at,
      paidAt: row.paid_at,
    };
  });
}

/** The signed-in farmer's own instalments, newest first. RLS scopes the rows. */
export async function listFarmerSettlements(): Promise<SettlementWithBooking[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("farmer_settlement_ledger")
    .select("*")
    .order("eligible_at", { ascending: false })
    .limit(50);

  return attachBookings(data ?? []);
}

/**
 * The administrator settlement queue.
 *
 * Every row here is money MANVASAM owes a farmer and has not yet transferred. The
 * configured provider cannot pay a beneficiary, so this queue is the operational
 * surface: an administrator makes the transfer, then records it.
 */
export async function listSettlementQueue(): Promise<SettlementWithBooking[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("farmer_settlement_ledger")
    .select("*")
    .in("status", ["queued", "processing", "failed"])
    .order("eligible_at", { ascending: true })
    .limit(100);

  return attachBookings(data ?? []);
}

/** Recent tourist payments, for the administrator's reconciliation view. */
export async function listRecentOrders(limit = 25): Promise<
  Array<PaymentOrderRecord & { bookingReference: string; createdAt: string; verificationSource: string | null }>
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("payment_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  const rows = data ?? [];
  if (rows.length === 0) return [];

  const { data: bookings } = await supabase
    .from("bookings")
    .select("id, booking_reference")
    .in("id", [...new Set(rows.map((row) => row.booking_id))]);

  const references = new Map((bookings ?? []).map((b) => [b.id, b.booking_reference]));

  return rows.map((row) => ({
    ...mapOrder(row),
    bookingReference: references.get(row.booking_id) ?? "—",
    createdAt: row.created_at,
    verificationSource: row.verification_source,
  }));
}

/**
 * Records that an administrator has actually transferred a farmer's instalment.
 *
 * The caller has already checked the role. A settlement can only move to paid from
 * queued, processing or failed — never from paid, and never twice.
 */
export async function markSettlementPaid(input: {
  settlementId: string;
  providerReference: string;
  actorUserId: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const admin = createSupabaseAdminClient();

  const { data: current } = await admin
    .from("farmer_settlement_ledger")
    .select("id, status, booking_id, milestone, amount_minor")
    .eq("id", input.settlementId)
    .maybeSingle();

  if (!current) return { ok: false, message: "That settlement does not exist." };
  if (current.status === "paid") return { ok: false, message: "This instalment is already recorded as paid." };
  if (!["queued", "processing", "failed"].includes(current.status)) {
    return { ok: false, message: "This instalment is not in a payable state." };
  }

  const { error } = await admin
    .from("farmer_settlement_ledger")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      provider_reference: input.providerReference,
    })
    .eq("id", input.settlementId)
    .in("status", ["queued", "processing", "failed"]);

  if (error) return { ok: false, message: "The settlement could not be recorded." };

  if (await allSettlementsPaid(current.booking_id)) {
    await setBookingStatus({
      bookingId: current.booking_id,
      status: "settled",
      allowedFrom: ["settlement_pending", "completed", "partially_paid"],
    });
  }

  await recordAudit({
    actorUserId: input.actorUserId,
    action: "settlement.marked_paid",
    entityType: "farmer_settlement",
    entityId: input.settlementId,
    metadata: {
      booking_id: current.booking_id,
      milestone: current.milestone,
      amount_minor: current.amount_minor,
      provider_reference: input.providerReference,
    },
  });

  return { ok: true };
}


/** Bookings whose visit is complete and whose final instalment has not been raised. */
export async function listFinalSettlementsDue(): Promise<
  Array<{
    bookingId: string;
    bookingReference: string;
    villageNameEn: string;
    completedAt: string | null;
    disputeOpen: boolean;
  }>
> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: bookings } = await supabase
    .from("bookings")
    .select("id, booking_reference, status, completed_at, dispute_opened_at, villages(name_en)")
    .in("status", ["completed", "settlement_pending"])
    .order("completed_at", { ascending: true })
    .limit(50);

  if (!bookings || bookings.length === 0) return [];

  const { data: finals } = await supabase
    .from("farmer_settlement_ledger")
    .select("booking_id")
    .eq("milestone", "final")
    .in("booking_id", bookings.map((b) => b.id));

  const raised = new Set((finals ?? []).map((row) => row.booking_id));

  return bookings
    .filter((booking) => !raised.has(booking.id))
    .map((booking) => {
      const village = booking.villages as unknown as { name_en: string } | null;
      return {
        bookingId: booking.id,
        bookingReference: booking.booking_reference,
        villageNameEn: village?.name_en ?? "",
        completedAt: booking.completed_at,
        disputeOpen: booking.dispute_opened_at !== null,
      };
    });
}

/**
 * Advances a booking's status as money moves.
 *
 * Server-owned: the caller is the service role, so `guard_booking_updates` does not
 * apply, and `guard_booking_status_transitions` returns early for a service caller.
 * The `allowedFrom` list is the guard instead — a status is only moved from a state
 * where the move makes sense, so a late or replayed webhook cannot rewind a booking.
 */
type BookingStatus = Database["public"]["Enums"]["booking_status"];

export async function setBookingStatus(input: {
  bookingId: string;
  status: Extract<BookingStatus, "payment_pending" | "partially_paid" | "settlement_pending" | "settled">;
  allowedFrom: BookingStatus[];
}): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("bookings")
    .update({
      status: input.status as Database["public"]["Enums"]["booking_status"],
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", input.bookingId)
    .in("status", input.allowedFrom)
    .select("id");

  if (error) return false;
  return (data ?? []).length > 0;
}

/** True once both instalments for a booking are recorded as paid. */
export async function allSettlementsPaid(bookingId: string): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("farmer_settlement_ledger")
    .select("milestone, status")
    .eq("booking_id", bookingId);

  const rows = data ?? [];
  const advance = rows.find((row) => row.milestone === "advance");
  const final = rows.find((row) => row.milestone === "final");

  return advance?.status === "paid" && final?.status === "paid";
}

export interface RateCardRow {
  code: string;
  label: string;
  unit: "per_participant" | "per_night" | "per_visitor_day" | "per_booking";
  amountInr: number;
}

/** The published rate card. Public data; RLS allows any reader. */
export async function loadRateCard(): Promise<RateCardRow[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("platform_rate_card")
    .select("code, label, unit, amount_inr")
    .eq("is_active", true);

  return (data ?? []).map((row) => ({
    code: row.code,
    label: row.label,
    unit: row.unit,
    amountInr: Number(row.amount_inr),
  }));
}

export interface QuoteInputs {
  visitors: number;
  nights: number;
  experiences: Array<{ participants: number; cataloguePriceInr: number | null }>;
  stay: { type: "homestay" | "farm_stay" | "hotel" | "guesthouse"; cataloguePriceInr: number | null } | null;
  mealDays: number;
  circuit: { cataloguePriceInr: number | null } | null;
  mitraRequired: boolean;
}

/** Everything a quote needs, read from the booking itself. */
export async function loadQuoteInputs(bookingId: string): Promise<QuoteInputs | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data: booking } = await supabase
    .from("bookings")
    .select("id, visitor_count, arrival_date, departure_date, accommodation_id, micro_circuit_id, language_assistance_required")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) return null;

  const nights = Math.max(
    1,
    Math.round(
      (new Date(booking.departure_date).getTime() - new Date(booking.arrival_date).getTime()) /
        86_400_000
    )
  );

  const [{ data: experiences }, { data: meals }, { data: stay }, { data: circuit }] =
    await Promise.all([
      supabase
        .from("booking_experiences")
        .select("participant_count, unit_price_inr")
        .eq("booking_id", bookingId),
      supabase.from("booking_food_selections").select("meal_count").eq("booking_id", bookingId),
      booking.accommodation_id
        ? supabase
            .from("accommodations")
            .select("accommodation_type, nightly_rate_inr, is_price_verified")
            .eq("id", booking.accommodation_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      booking.micro_circuit_id
        ? supabase
            .from("micro_circuits")
            .select("additional_price_inr, is_price_verified")
            .eq("id", booking.micro_circuit_id)
            .maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

  const mealCount = (meals ?? []).reduce((sum, row) => sum + (row.meal_count ?? 1), 0);

  return {
    visitors: booking.visitor_count,
    nights,
    experiences: (experiences ?? []).map((row) => ({
      participants: row.participant_count,
      cataloguePriceInr: row.unit_price_inr && row.unit_price_inr > 0 ? Number(row.unit_price_inr) : null,
    })),
    stay: stay
      ? {
          type: stay.accommodation_type as "homestay" | "farm_stay" | "hotel" | "guesthouse",
          cataloguePriceInr:
            stay.is_price_verified && stay.nightly_rate_inr && stay.nightly_rate_inr > 0
              ? Number(stay.nightly_rate_inr)
              : null,
        }
      : null,
    mealDays: mealCount > 0 ? nights : 0,
    circuit: circuit
      ? {
          cataloguePriceInr:
            circuit.is_price_verified && circuit.additional_price_inr && circuit.additional_price_inr > 0
              ? Number(circuit.additional_price_inr)
              : null,
        }
      : null,
    mitraRequired: booking.language_assistance_required,
  };
}

/**
 * Writes the platform quote onto the booking.
 *
 * Server-owned financial fields, so this runs with the service role. The status
 * moves to payment_pending in the same call, which is what makes the visitor see an
 * amount and a Pay button at the moment the host accepts.
 */
export async function applyQuote(input: {
  bookingId: string;
  totalMinor: number;
  hostPayoutMinor: number;
  platformFeeMinor: number;
  mitraMinor: number;
  stayMinor: number;
  actorUserId: string | null;
}): Promise<boolean> {
  const admin = createSupabaseAdminClient();

  const { data, error } = await admin
    .from("bookings")
    .update({
      total_amount_inr: input.totalMinor / 100,
      farmer_allocation_inr: input.hostPayoutMinor / 100,
      platform_fee_inr: input.platformFeeMinor / 100,
      // The Mitra's fee is paid to the Mitra, outside the host's share, so it is
      // recorded separately. The stay is NOT recorded as a separate allocation:
      // it is already part of the host payout, and writing both made the visible
      // breakdown add up to more than the visitor pays.
      mitra_allocation_inr: input.mitraMinor / 100,
      accommodation_allocation_inr: 0,
      quotation_status: "platform_quoted",
      status: "payment_pending",
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", input.bookingId)
    .in("status", ["confirmed", "awaiting_mitra_assignment"])
    .select("id");

  if (error) return false;

  await recordAudit({
    actorUserId: input.actorUserId,
    action: "booking.quoted",
    entityType: "booking",
    entityId: input.bookingId,
    metadata: {
      total_minor: input.totalMinor,
      host_payout_minor: input.hostPayoutMinor,
      platform_fee_minor: input.platformFeeMinor,
    },
  });

  return (data ?? []).length > 0;
}
