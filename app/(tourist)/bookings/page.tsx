import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { listVisibleBookings } from "@/features/bookings/repository";
import { Eyebrow, Metric } from "@/components/shared/Editorial";
import { MarkerBadge } from "@/components/shared/StatusBadge";
import { ContourWatermark } from "@/components/shared/HeritageMotifs";

// Always rendered per request: a booking's money changes as the host and the
// visitor act, and a cached page showed a visitor ₹0 after their host had priced it.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "My trips" };

const OPEN_STATES = [
  "submitted",
  "capacity_validation",
  "awaiting_host_response",
  "awaiting_mitra_assignment",
  "payment_pending",
  "partially_paid",
];

async function MyTrips() {
  await connection();
  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    "/bookings"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const bookings = await listVisibleBookings();
  const mine = bookings.filter((booking) => booking.touristUserId === ctx.userId);
  const open = mine.filter((booking) => OPEN_STATES.includes(booking.status)).length;
  const confirmed = mine.filter((booking) =>
    ["confirmed", "in_progress", "completed", "settled", "settlement_pending"].includes(
      booking.status
    )
  ).length;

  return (
    <main className="flex-1">
      <section className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm">
        <ContourWatermark className="pointer-events-none absolute -right-20 -top-24 h-[360px] w-[360px] text-gold/15" />
        <div className="editorial-shell relative py-10 md:py-14">
          <Eyebrow tone="ivory">{t.tourist.list.title}</Eyebrow>
          <h1 className="mt-3 font-serif text-[2rem] leading-tight font-semibold sm:text-[2.6rem]">
            {t.tourist.list.title}
          </h1>
          <p className="mt-3 max-w-[56ch] text-[13px] leading-6 text-ivory-warm/75">
            {t.tourist.list.subtitle}
          </p>
          <div className="mt-6 flex gap-8 border-t border-ivory-warm/20 pt-5">
            <Metric tone="light" value={String(mine.length).padStart(2, "0")} label={t.tourist.list.title} size="sm" />
            <Metric tone="light" value={String(open).padStart(2, "0")} label={t.tourist.detail.status} size="sm" />
            <Metric tone="light" value={String(confirmed).padStart(2, "0")} label={t.villages.verificationBadge.verified} size="sm" />
          </div>
        </div>
      </section>

      <section className="surface-ivory">
        <div className="editorial-shell max-w-4xl py-10">
          {mine.length === 0 ? (
            <div className="space-y-4">
              <Alert variant="info">{t.tourist.list.empty}</Alert>
              <Link href="/villages" className={buttonVariants({ variant: "outline" })}>
                {t.tourist.list.browse}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-outline/20 border-y border-outline/20">
              {mine.map((booking) => (
                <li key={booking.id}>
                  <Link
                    href={`/bookings/${booking.bookingReference}`}
                    className="group grid gap-3 py-4 transition-colors hover:bg-surface/60 sm:grid-cols-12 sm:items-center"
                  >
                    <div className="sm:col-span-4">
                      <p className="font-mono text-[12px] tracking-[0.08em] text-foreground">
                        {booking.bookingReference}
                      </p>
                      <p className="mt-1 text-[12px] text-muted-foreground">
                        {formatLocalizedDate(booking.arrivalDate, locale)} →{" "}
                        {formatLocalizedDate(booking.departureDate, locale)}
                      </p>
                    </div>
                    <div className="sm:col-span-3">
                      <MarkerBadge>{booking.status.replace(/_/g, " ")}</MarkerBadge>
                    </div>
                    <div className="text-[12px] text-muted-foreground sm:col-span-3">
                      {booking.visitorCount} {t.tourist.book.visitors.toLowerCase()}
                    </div>
                    <div className="sm:col-span-2 sm:text-right">
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-terracotta-deep">
                        {t.tourist.detail.title}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-8 max-w-[62ch] border-l-2 border-gold pl-4 text-[11px] leading-5 text-muted-foreground">
            {t.tourist.book.sandbox}
          </p>
        </div>
      </section>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="MY TRIPS" />
      }
    >
      <MyTrips />
    </Suspense>
  );
}
