import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { Eyebrow } from "@/components/shared/Editorial";
import { RidgeDivider } from "@/components/shared/HeritageMotifs";
import { formatMinorUnits } from "@/lib/payments/money";
import { findOrderByProviderOrderId, getBookingForPayment } from "@/features/payments/repository";
import { SandboxPayForm } from "@/features/payments/PaymentForms";

export const metadata: Metadata = {
  title: "Sandbox checkout",
  robots: { index: false, follow: false },
};

/**
 * The sandbox checkout page.
 *
 * It exists so the payment path can be exercised end to end before a gateway is
 * onboarded. It is deliberately plain about what it is: no money moves, and the
 * only thing it proves is that verification and settlement records work.
 */
export default async function SandboxCheckoutPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const order = await findOrderByProviderOrderId(orderId);

  if (!order) notFound();

  const booking = await getBookingForPayment(order.bookingId);
  const alreadyPaid = order.status === "paid";

  return (
    <main className="flex-1">
      <section className="on-dark relative isolate overflow-hidden bg-emerald-deep text-ivory-warm">
        <div className="editorial-shell relative py-12 sm:py-16">
          <Eyebrow tone="ivory">Sandbox checkout</Eyebrow>
          <h1 className="mt-4 max-w-[22ch] font-serif text-3xl leading-tight text-ivory-cream sm:text-4xl">
            No money moves here.
          </h1>
          <p className="mt-3 max-w-[60ch] text-sm leading-6 text-ivory-warm/75">
            This is a sandbox payment for testing. It records a verified payment
            against your booking so the rest of the flow can be checked, but no card,
            UPI account or bank transfer is involved, and no farmer is paid by it.
          </p>
        </div>
        <RidgeDivider tone="ivory" className="text-background" />
      </section>

      <section className="editorial-shell py-10">
        <div className="max-w-xl rounded-[2px] border border-outline/25 bg-surface-elevated p-6">
          <dl className="space-y-3 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">Booking</dt>
              <dd className="font-mono text-[13px] text-foreground">
                {booking?.reference ?? order.reference}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">Village</dt>
              <dd className="text-foreground">{booking?.villageNameEn ?? "—"}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-outline/20 pt-3">
              <dt className="font-label text-muted-foreground">Amount</dt>
              <dd className="font-mono text-lg text-foreground">
                {formatMinorUnits(order.amountMinor)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">Status</dt>
              <dd className="font-mono text-[11px] uppercase tracking-[0.14em] text-forest-muted">
                {order.status}
              </dd>
            </div>
          </dl>

          <div className="mt-6">
            {alreadyPaid ? (
              <p className="text-sm text-forest">
                This order is already paid. Nothing further to do.
              </p>
            ) : (
              <SandboxPayForm providerOrderId={order.providerOrderId ?? ""} amountMinor={order.amountMinor} />
            )}
          </div>

          <p className="mt-6 border-t border-outline/20 pt-4 text-[11px] leading-5 text-muted-foreground">
            In production this page does not exist: the visitor is sent to the
            provider&apos;s hosted checkout and the payment is confirmed by a signed
            webhook.
          </p>

          {booking ? (
            <Link
              href={`/bookings/${booking.reference}`}
              className="mt-4 inline-block text-[11px] font-semibold text-terracotta-deep underline decoration-gold underline-offset-4"
            >
              Back to the booking
            </Link>
          ) : null}
        </div>
      </section>
    </main>
  );
}
