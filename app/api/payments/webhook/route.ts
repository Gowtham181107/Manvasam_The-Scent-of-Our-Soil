import { NextResponse } from "next/server";

import { getPaymentProvider } from "@/lib/payments/provider";
import {
  findOrderByProviderOrderId,
  markWebhookProcessed,
  recordWebhookEvent,
} from "@/features/payments/repository";
import { applyVerifiedPayment } from "@/features/payments/service";

export const dynamic = "force-dynamic";

/**
 * Provider webhook.
 *
 * Order of operations, and each one matters:
 *   1. read the raw body — a parsed body cannot be verified
 *   2. verify the signature before looking at a single field
 *   3. record the event; the unique (provider, provider_event_id) makes a replay a
 *      no-op, so a provider retrying for an hour cannot double-charge or
 *      double-settle
 *   4. apply the payment through the same guarded path the sandbox checkout uses
 *
 * A bad signature is a 401 and is recorded as unverified. A malformed but correctly
 * signed body is a 200 with an outcome, so the provider stops retrying something we
 * can never process.
 */
export async function POST(request: Request) {
  const raw = await request.text();

  let provider;
  try {
    provider = getPaymentProvider();
  } catch {
    return NextResponse.json({ error: "payments_not_configured" }, { status: 503 });
  }

  const signature =
    request.headers.get("x-manvasam-sandbox-signature") ??
    request.headers.get("x-razorpay-signature");

  const signatureVerified = provider.verifyWebhookSignature(raw, signature);

  let payload: {
    id?: string;
    type?: string;
    data?: { orderId?: string; paymentId?: string; amountMinor?: number };
  } = {};

  try {
    payload = JSON.parse(raw) as typeof payload;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const eventId = payload.id ?? "";
  const eventType = payload.type ?? "unknown";

  if (!eventId) {
    return NextResponse.json({ error: "missing_event_id" }, { status: 400 });
  }

  if (!signatureVerified) {
    await recordWebhookEvent({
      provider: provider.name,
      eventId,
      eventType,
      signatureVerified: false,
      payload,
    });
    return NextResponse.json({ error: "signature_invalid" }, { status: 401 });
  }

  const firstDelivery = await recordWebhookEvent({
    provider: provider.name,
    eventId,
    eventType,
    signatureVerified: true,
    payload,
  });

  if (!firstDelivery) {
    // Already seen. Answer 200 so the provider stops retrying.
    return NextResponse.json({ ok: true, duplicate: true });
  }

  try {
    if (eventType !== "payment.captured") {
      await markWebhookProcessed(provider.name, eventId, "ignored");
      return NextResponse.json({ ok: true, ignored: eventType });
    }

    const orderId = payload.data?.orderId;
    const paymentId = payload.data?.paymentId;
    const amountMinor = Number(payload.data?.amountMinor ?? 0);

    if (!orderId || !paymentId) {
      await markWebhookProcessed(provider.name, eventId, "invalid_payload", "missing order or payment id");
      return NextResponse.json({ ok: true, ignored: "invalid_payload" });
    }

    const order = await findOrderByProviderOrderId(orderId);
    if (!order) {
      await markWebhookProcessed(provider.name, eventId, "unknown_order", orderId);
      return NextResponse.json({ ok: true, ignored: "unknown_order" });
    }

    const applied = await applyVerifiedPayment({
      order,
      reportedAmountMinor: amountMinor,
      providerPaymentId: paymentId,
      source: "webhook",
      actorUserId: null,
    });

    await markWebhookProcessed(
      provider.name,
      eventId,
      applied.ok ? "applied" : `refused:${applied.reason ?? "unknown"}`
    );

    return NextResponse.json({ ok: true, applied: applied.ok });
  } catch (error) {
    await markWebhookProcessed(
      provider.name,
      eventId,
      "error",
      error instanceof Error ? error.message : "unknown"
    );
    // 500 so the provider retries: the event is recorded, so a retry is safe.
    return NextResponse.json({ error: "processing_failed" }, { status: 500 });
  }
}
