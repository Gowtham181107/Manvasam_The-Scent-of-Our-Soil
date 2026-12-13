import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { PortalShell } from "@/components/shared/PortalShell";
import { FarmerNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR } from "@/lib/i18n/format";
import {
  countAwaitingHostDecision,
  countUpcomingConfirmed,
  summariseEarnings,
} from "@/lib/bookings/earnings";
import {
  getFarmerWorkspace,
  listFarmerExperiences,
  listIncomingRequests,
} from "@/features/farmers/repository";
import { listKnowledgeEntriesForCustodian } from "@/features/knowledge/repository";

async function FarmerDashboard() {
  await connection();
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getFarmerWorkspace(ctx.userId);
  const bookings = workspace.farmerProfileId
    ? await listIncomingRequests(workspace.farmerProfileId)
    : [];
  const experiences = workspace.farmerProfileId
    ? await listFarmerExperiences(workspace.farmerProfileId)
    : [];
  const knowledge = await listKnowledgeEntriesForCustodian();

  const earnings = summariseEarnings(bookings);
  const awaiting = countAwaitingHostDecision(bookings);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <PortalShell portalKey="farmer" user={ctx.profile}>
      <FarmerNav />

      <div className="mb-10 max-w-[65ch]">
        <p className="font-label text-terracotta-deep">{t.farmer.dashboard.profileHeading}</p>
        <h2 className="mt-2 font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
          {t.farmer.dashboard.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t.farmer.dashboard.subtitle}
        </p>
      </div>

      {!workspace.farmerProfileId ? (
        <Alert variant="warning" className="mb-8">
          {t.farmer.dashboard.profileMissing}
        </Alert>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Incoming requests — the custodian's first job, given the widest column. */}
        <section className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
            <h3 className="font-serif text-[1.35rem] font-semibold text-foreground">
              {t.farmer.dashboard.incomingRequests}
            </h3>
            <span className="font-metric text-forest">{awaiting}</span>
          </div>

          {bookings.filter((b) => b.status === "awaiting_host_response").length === 0 ? (
            <p className="mt-6 max-w-[55ch] text-sm leading-6 text-muted-foreground">
              {t.farmer.requests.empty}
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {bookings
                .filter((b) => b.status === "awaiting_host_response")
                .slice(0, 4)
                .map((booking) => (
                  <li key={booking.id} className="flex flex-wrap items-baseline justify-between gap-3 py-4">
                    <div>
                      <p className="font-label text-muted-foreground">{booking.bookingReference}</p>
                      <p className="mt-1 text-sm text-foreground">
                        {booking.arrivalDate} → {booking.departureDate} · {booking.visitorCount}{" "}
                        {t.farmer.requests.visitors.toLowerCase()}
                      </p>
                    </div>
                    <Link
                      href="/farmer/requests"
                      className="font-label text-terracotta-deep transition-botanical hover:text-terracotta"
                    >
                      {t.farmer.requests.accept} →
                    </Link>
                  </li>
                ))}
            </ul>
          )}

          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-border pt-6">
            <div>
              <p className="font-label text-muted-foreground">{t.farmer.dashboard.knowledgeEntries}</p>
              <p className="mt-1 font-metric text-foreground">{knowledge.length}</p>
            </div>
            <div>
              <p className="font-label text-muted-foreground">{t.farmer.dashboard.activeExperiences}</p>
              <p className="mt-1 font-metric text-foreground">
                {experiences.filter((item) => item.isActive).length}
              </p>
            </div>
            <div>
              <p className="font-label text-muted-foreground">{t.farmer.dashboard.upcomingStays}</p>
              <p className="mt-1 font-metric text-foreground">
                {countUpcomingConfirmed(bookings, today)}
              </p>
            </div>
          </div>
        </section>

        {/* Host controls — quiet facts on hairlines, never a stat-card grid. */}
        <aside className="lg:col-span-5 lg:border-l lg:border-border lg:pl-10">
          <h3 className="border-b border-border pb-3 font-serif text-[1.35rem] font-semibold text-foreground">
            {t.farmer.dashboard.accepting}
          </h3>

          <dl className="mt-4 space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.farmer.dashboard.village}</dt>
              <dd className="text-sm text-foreground">{workspace.villageName ?? "—"}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.farmer.dashboard.verification}</dt>
              <dd>
                <Badge variant={workspace.verificationStatus === "verified" ? "forest" : "gold"}>
                  {workspace.verificationStatus ?? "not_onboarded"}
                </Badge>
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.farmer.dashboard.capacity}</dt>
              <dd className="font-label text-foreground">
                {workspace.maxVisitorsPerSession ?? "—"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.farmer.dashboard.accepting}</dt>
              <dd className="font-label text-foreground">
                {workspace.isAcceptingBookings
                  ? t.farmer.dashboard.acceptingYes
                  : t.farmer.dashboard.acceptingNo}
              </dd>
            </div>
          </dl>

          <div className="mt-8 border-t border-border pt-6">
            <p className="font-label text-muted-foreground">{t.farmer.earnings.settledTotal}</p>
            <p className="mt-1 font-metric text-foreground">
              {formatLocalizedCurrencyINR(earnings.completedInr, locale)}
            </p>
            <p className="mt-4 font-label text-muted-foreground">{t.farmer.earnings.pendingTotal}</p>
            <p className="mt-1 font-metric text-muted-foreground">
              {formatLocalizedCurrencyINR(earnings.pendingInr, locale)}
            </p>
            <Link
              href="/farmer/earnings"
              className="mt-4 inline-block font-label text-terracotta-deep transition-botanical hover:text-terracotta"
            >
              {t.farmer.earnings.perBooking} →
            </Link>
          </div>

          <div className="mt-8 space-y-2 border-t border-border pt-6">
            <Link href="/farmer/availability" className="block font-label text-foreground transition-botanical hover:text-terracotta">
              {t.farmer.nav.availability} →
            </Link>
            <Link href="/farmer/experiences" className="block font-label text-foreground transition-botanical hover:text-terracotta">
              {t.farmer.nav.experiences} →
            </Link>
            <Link href="/farmer/knowledge" className="block font-label text-foreground transition-botanical hover:text-terracotta">
              {t.farmer.nav.knowledge} →
            </Link>
          </div>
        </aside>
      </div>
    </PortalShell>
  );
}

export default function FarmerPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading your workspace…
        </div>
      }
    >
      <FarmerDashboard />
    </Suspense>
  );
}
