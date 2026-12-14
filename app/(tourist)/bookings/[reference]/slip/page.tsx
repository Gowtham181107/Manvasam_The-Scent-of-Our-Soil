import { notFound } from "next/navigation";
import Link from "next/link";

import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { formatMinorUnits, toMinorUnits } from "@/lib/payments/money";
import { paymentSplit } from "@/lib/payments/split";
import { findOrderForBooking, getActivePolicy, listSettlementsForFarmer } from "@/features/payments/repository";

export const metadata = { title: "Payment slip", robots: { index: false, follow: false } };

/**
 * A printable payment slip.
 *
 * The host asked for the money to be something they can keep and hand over, not a
 * screen they have to re-open. This page is the slip: print it or save it as PDF
 * from the browser. It shows the booking, the quoted total, the host's share and
 * the instalments already recorded — nothing a host should not see.
 */
export default async function PaymentSlipPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const ctx = await requirePortalRole(
    ["farmer", "host", "tourist", "field_admin", "super_admin"],
    "/bookings"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const booking = await findBookingByReference(reference);
  if (!booking) notFound();

  const isHost = booking.farmerUserId === ctx.userId;
  const isTourist = booking.touristUserId === ctx.userId;
  const isAdmin = ctx.activeRoles.includes("field_admin") || ctx.activeRoles.includes("super_admin");
  if (!isHost && !isTourist && !isAdmin) notFound();

  // The payment tables arrive with a migration. If that migration has not been
  // applied, these reads fail — and a slip is not worth an error screen.
  const [order, settlements, policy] = await Promise.all([
    findOrderForBooking(booking.id).catch(() => null),
    listSettlementsForFarmer().catch(() => []),
    getActivePolicy().catch(() => null),
  ]);

  const mine = settlements.filter((row) => row.bookingId === booking.id);

  const split = paymentSplit({
    totalInr: booking.totalAmountInr,
    hostInr: booking.farmerAllocationInr,
    mitraInr: booking.mitraAllocationInr,
    platformFeeInr: booking.platformFeeInr,
  });
  const totalMinor = toMinorUnits(split.totalInr.toFixed(2));
  const hostMinor = toMinorUnits(split.hostInr.toFixed(2));

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-10 print:max-w-none print:px-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link
          href={`/bookings/${booking.reference}`}
          className="text-[11px] font-semibold text-terracotta-deep underline decoration-gold underline-offset-4"
        >
          Back to the booking
        </Link>
        <span className="text-[11px] text-muted-foreground">
          Print or save as PDF from your browser
        </span>
      </div>

      <header className="border-b border-outline/40 pb-4">
        <p className="font-label text-terracotta-deep">MANVASAM payment slip</p>
        <h1 className="mt-1 font-mono text-[1.4rem] tracking-[0.02em] text-foreground">
          {booking.reference}
        </h1>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {booking.villageNameEn} · {formatLocalizedDate(booking.arrivalDate, locale)} to{" "}
          {formatLocalizedDate(booking.departureDate, locale)} · {booking.visitorCount}{" "}
          {t.tourist.book.visitors.toLowerCase()}
        </p>
      </header>

      <section className="mt-6">
        <h2 className="font-serif text-[1.1rem] font-semibold text-foreground">
          {t.farmer.requests.priceSet}
        </h2>
        <dl className="mt-3 space-y-3 text-sm">
          <Row label="Total the visitor pays" value={formatMinorUnits(totalMinor)} strong />
          {split.lines.map((line) => (
            <div key={line.key}>
              <Row label={line.label} value={formatMinorUnits(toMinorUnits(line.amountInr.toFixed(2)))} />
              <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">{line.note}</p>
            </div>
          ))}
          <div className="border-t border-outline/30 pt-2">
            <Row label="Host advance (on payment)" value={formatMinorUnits(Math.round(hostMinor / 2))} />
            <Row
              label="Host final (after the visit)"
              value={formatMinorUnits(hostMinor - Math.round(hostMinor / 2))}
            />
          </div>
        </dl>
        {split.balanced ? null : (
          <p className="mt-2 text-[11px] font-semibold text-terracotta-deep">
            These shares do not add up to the total: {formatMinorUnits(toMinorUnits(split.differenceInr.toFixed(2)))} is unaccounted for. Tell an administrator.
          </p>
        )}
        <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
          {policy
            ? `The split follows the active policy: ${policy.farmerAdvancePct}% advance, ${policy.farmerFinalPct}% final. Amounts are in rupees.`
            : "Amounts are in rupees."}
        </p>
      </section>

      <section className="mt-6 border-t border-outline/30 pt-4">
        <h2 className="font-serif text-[1.1rem] font-semibold text-foreground">Instalments</h2>
        {mine.length === 0 ? (
          <p className="mt-2 text-[12px] text-muted-foreground">
            No instalment recorded yet. The advance is queued once the visitor pays.
          </p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {mine.map((row) => (
              <li key={row.id} className="flex justify-between gap-4">
                <span className="text-muted-foreground">
                  {row.milestone === "advance" ? "Advance" : "Final"} · {row.status}
                </span>
                <span className="font-mono">{formatMinorUnits(row.amountMinor)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 border-t border-outline/30 pt-4">
        <h2 className="font-serif text-[1.1rem] font-semibold text-foreground">Payment</h2>
        <p className="mt-2 text-[12px] text-muted-foreground">
          {order
            ? `${order.reference} · ${order.status.toUpperCase()}${order.paidAt ? ` · paid ${formatLocalizedDate(order.paidAt, locale)}` : ""}`
            : "The visitor has not started payment yet."}
        </p>
      </section>

      <footer className="mt-8 border-t border-outline/30 pt-3 text-[10px] leading-4 text-muted-foreground">
        MANVASAM · The Scent of Our Soil. Payments run in sandbox: no real money
        moves, and a host instalment is only marked paid once an administrator records
        the transfer.
      </footer>
    </main>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 ${strong ? "border-t border-outline/30 pt-2 font-semibold" : ""}`}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-mono text-foreground">{value}</dd>
    </div>
  );
}

async function findBookingByReference(reference: string) {
  const { createSupabaseServerClient } = await import("@/lib/supabase/server");
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("bookings")
    .select("id, booking_reference, status, tourist_user_id, farmer_id, arrival_date, departure_date, visitor_count, total_amount_inr, farmer_allocation_inr, platform_fee_inr, mitra_allocation_inr, villages(name_en)")
    .eq("booking_reference", reference)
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
    farmerUserId,
    arrivalDate: data.arrival_date,
    departureDate: data.departure_date,
    visitorCount: data.visitor_count,
    totalAmountInr: Number(data.total_amount_inr),
    farmerAllocationInr: Number(data.farmer_allocation_inr),
    platformFeeInr: Number(data.platform_fee_inr),
    mitraAllocationInr: Number(data.mitra_allocation_inr),
    villageNameEn: village?.name_en ?? "",
  };
}
