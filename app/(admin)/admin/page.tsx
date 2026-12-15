import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { PortalShell } from "@/components/shared/PortalShell";
import { AdminNav } from "@/components/shared/PortalNav";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate, formatLocalizedNumber } from "@/lib/i18n/format";
import {
  getImpactSummary,
  listPendingVerifications,
  listRecentAuditEvents,
} from "@/features/admin/repository";
import { MetricCard } from "@/components/shared/Editorial";
import { EmptyState, RegistrySection, StateChip } from "@/components/shared/Registry";
import { CapacityConfigForm, VillageVerificationForm } from "@/features/admin/AdminForms";
import { MarkerBadge } from "@/components/shared/StatusBadge";

async function AdminDashboard() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [impact, pending, audit] = await Promise.all([
    getImpactSummary(),
    listPendingVerifications(),
    listRecentAuditEvents(10),
  ]);

  const verifiedStays = impact.villages.reduce((sum, v) => sum + v.verifiedStays, 0);
  const verifiedExperiences = impact.villages.reduce(
    (sum, v) => sum + v.verifiedExperiences,
    0
  );

  const totals = [
    {
      label: t.admin.dashboard.bookings,
      value: impact.totals.bookings,
      href: "/admin/bookings",
    },
    {
      label: t.admin.dashboard.visitors,
      value: impact.totals.visitors,
      href: "/admin/bookings",
    },
    {
      label: t.admin.dashboard.verifiedOfferings,
      value: impact.totals.verifiedOfferings,
      href: "/admin/verifications",
    },
    {
      label: t.admin.dashboard.knowledgeEntries,
      value: impact.totals.knowledgeEntries,
      href: "/admin/verifications",
    },
    {
      label: t.admin.grievances.title,
      value: impact.totals.openGrievances,
      href: "/admin/grievances",
    },
  ];

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <AdminNav />

      <RegistrySection
        eyebrow={t.admin.dashboard.title}
        title={t.admin.dashboard.impact}
        lead={t.admin.dashboard.subtitle}
        count={pending.length}
        actions={
          <Link
            href="/admin/verifications"
            className="inline-flex min-h-10 items-center gap-2 rounded-[2px] bg-emerald-canopy px-4 text-[13px] font-semibold text-ivory-cream transition-colors hover:bg-emerald-moss"
          >
            {t.admin.nav.verifications}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      >
        {/* Platform totals — one row of metric cards. */}
        <div className="grid grid-cols-2 gap-4 py-5 sm:grid-cols-3 lg:grid-cols-5">
          {totals.map((item) => (
            <Link key={item.label} href={item.href} className="group block">
              <MetricCard
                label={item.label}
                value={formatLocalizedNumber(item.value, locale)}
                note={
                  <span className="opacity-0 transition-opacity group-hover:opacity-100">
                    {t.admin.dashboard.viewAll} →
                  </span>
                }
                className="transition-colors duration-200 group-hover:border-terracotta/40"
              />
            </Link>
          ))}
        </div>
      </RegistrySection>

      <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Village registry — the substance, given the wide column. */}
        <section className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 border-b border-outline/30 pb-3">
            <h3 className="font-serif text-[1.3rem] font-semibold text-foreground">
              {t.admin.dashboard.villages}
            </h3>
            <span className="font-mono text-[11px] text-muted-foreground">
              {String(impact.villages.length).padStart(2, "0")}
            </span>
          </div>

          <ul className="divide-y divide-outline/20">
            {impact.villages.map((village) => (
              <li key={village.villageId} className="register-row">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <p className="font-serif text-[1.15rem] font-semibold text-foreground">
                    {village.villageName}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <StateChip tone={village.bookings > 0 ? "active" : "neutral"}>
                      {village.bookings} {t.admin.dashboard.bookings.toLowerCase()}
                    </StateChip>
                    {village.dailyVisitorCapacity === null ? (
                      <StateChip tone="attention">{t.admin.capacityUnset}</StateChip>
                    ) : (
                      <StateChip tone="waiting">
                        {village.dailyVisitorCapacity} {t.admin.dashboard.visitors.toLowerCase()}/day
                      </StateChip>
                    )}
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <dt className="font-label text-muted-foreground">
                      {t.admin.dashboard.verifiedOfferings}
                    </dt>
                    <dd className="mt-1 font-mono text-[1.1rem] text-foreground">
                      {village.verifiedExperiences + village.verifiedStays}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-muted-foreground">
                      {t.admin.dashboard.visitors}
                    </dt>
                    <dd className="mt-1 font-mono text-[1.1rem] text-foreground">
                      {village.visitors}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-muted-foreground">
                      {t.admin.dashboard.knowledgeEntries}
                    </dt>
                    <dd className="mt-1 font-mono text-[1.1rem] text-foreground">
                      {village.knowledgeEntries}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-muted-foreground">
                      {t.admin.mitras.village}
                    </dt>
                    <dd className="mt-1 font-mono text-[1.1rem] text-foreground">
                      {village.custodians}
                    </dd>
                  </div>
                </dl>

                <details className="group mt-3 border-t border-outline/20 pt-2">
                  <summary className="flex min-h-9 cursor-pointer list-none items-center gap-2 text-[11px] font-semibold text-terracotta-deep [&::-webkit-details-marker]:hidden">
                    <span
                      aria-hidden="true"
                      className="text-[10px] transition-transform group-open:rotate-90"
                    >
                      ›
                    </span>
                    {t.admin.capacity.dailyLimit} · {t.admin.verifications.status}
                  </summary>

                  <div className="mt-3 space-y-5">
                    <CapacityConfigForm
                      villageId={village.villageId}
                      currentCapacity={village.dailyVisitorCapacity}
                    />
                    <div className="border-t border-outline/20 pt-4">
                      <VillageVerificationForm
                        villageId={village.villageId}
                        currentStatus={village.verificationStatus}
                      />
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>

          <p className="mt-4 border-l-2 border-gold pl-3 text-[11px] leading-5 text-muted-foreground">
            {t.admin.impact.subtitle}
          </p>
        </section>

        {/* Queue, registry state and the accountability trail. */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="card-surface p-5">
            <div className="flex items-baseline justify-between gap-4 border-b border-outline/30 pb-3">
              <h3 className="font-serif text-[1.3rem] font-semibold text-foreground">
                {t.admin.dashboard.pendingVerifications}
              </h3>
              <Link
                href="/admin/verifications"
                className="font-label text-terracotta-deep transition-colors hover:text-terracotta"
              >
                {t.admin.dashboard.viewAll} →
              </Link>
            </div>

            <div className="mt-4 flex items-end justify-between gap-4">
              <p className="font-mono text-[2rem] leading-none text-terracotta-deep">
                {String(pending.length).padStart(2, "0")}
              </p>
              <div className="flex gap-2">
                <MarkerBadge>{verifiedStays} stays</MarkerBadge>
                <MarkerBadge>{verifiedExperiences} experiences</MarkerBadge>
              </div>
            </div>

            {pending.length > 0 ? (
              <ul className="mt-4 divide-y divide-outline/20 border-t border-outline/25">
                {pending.slice(0, 5).map((item) => (
                  <li
                    key={`${item.kind}-${item.id}`}
                    className="register-row flex items-baseline justify-between gap-3"
                  >
                    <span className="text-[13px] text-foreground">{item.title}</span>
                    <span className="font-label text-muted-foreground">{item.kind}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                title={t.admin.verifications.title}
                body={t.admin.verifications.empty}
              />
            )}
          </div>

          <div className="card-surface p-5">
            <div className="flex items-center justify-between gap-3 border-b border-outline/30 pb-3">
              <h3 className="font-serif text-[1.3rem] font-semibold text-foreground">
                {t.admin.audit.title}
              </h3>
              <ShieldCheck aria-hidden="true" className="h-4 w-4 text-forest-soft" />
            </div>
            <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
              {t.admin.audit.subtitle}
            </p>

            {audit.length === 0 ? (
              <p className="mt-4 text-[12px] leading-5 text-muted-foreground">
                {t.admin.audit.empty}
              </p>
            ) : (
              <ol className="mt-3 divide-y divide-outline/20">
                {audit.map((event) => (
                  <li key={event.id} className="register-row flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-[11px] text-foreground">
                        {event.action}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {event.entityType}
                        {event.actorRole ? ` · ${event.actorRole}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                      {formatLocalizedDate(event.createdAt, locale)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className="card-surface space-y-2 p-5">
            {[
              { href: "/admin/bookings", label: t.admin.nav.bookings },
              { href: "/admin/mitras", label: t.admin.nav.mitras },
              { href: "/admin/grievances", label: t.admin.nav.grievances },
              { href: "/admin/impact", label: t.admin.impact.title },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between gap-3 font-label text-foreground transition-colors hover:text-terracotta"
              >
                {item.label}
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="ADMINISTRATION" />}>
      <AdminDashboard />
    </Suspense>
  );
}
