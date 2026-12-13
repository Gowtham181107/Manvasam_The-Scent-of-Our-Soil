import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { ImpactBars } from "@/components/shared/ImpactBars";
import { Eyebrow, Metric } from "@/components/shared/Editorial";
import { MarkerBadge } from "@/components/shared/StatusBadge";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedNumber } from "@/lib/i18n/format";
import { getImpactSummary } from "@/features/admin/repository";

async function Impact() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/impact");
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const impact = await getImpactSummary();

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <PortalNav
        items={[
          { href: "/admin", label: t.admin.nav.dashboard },
          { href: "/admin/verifications", label: t.admin.nav.verifications },
          { href: "/admin/bookings", label: t.admin.nav.bookings },
          { href: "/admin/mitras", label: t.admin.nav.mitras },
          { href: "/admin/grievances", label: t.admin.nav.grievances },
          { href: "/admin/impact", label: t.admin.impact.title },
        ]}
      />

      <div className="mb-8">
        <Eyebrow>{t.admin.impact.title}</Eyebrow>
        <h2 className="mt-3 font-serif text-[1.65rem] leading-tight font-semibold text-foreground sm:text-[2rem]">
          {t.admin.impact.title}
        </h2>
        <p className="mt-2 max-w-[62ch] text-[13px] leading-6 text-muted-foreground">
          {t.admin.impact.subtitle}
        </p>
      </div>

      {/* Totals — every figure counted from stored rows. */}
      <div className="mb-8 grid grid-cols-2 gap-6 border-y border-outline/25 py-5 sm:grid-cols-3 lg:grid-cols-5">
        <Metric
          value={formatLocalizedNumber(impact.totals.bookings, locale)}
          label={t.admin.dashboard.bookings}
          size="md"
        />
        <Metric
          value={formatLocalizedNumber(impact.totals.visitors, locale)}
          label={t.admin.dashboard.visitors}
          size="md"
        />
        <Metric
          value={formatLocalizedNumber(impact.totals.verifiedOfferings, locale)}
          label={t.admin.dashboard.verifiedOfferings}
          size="md"
        />
        <Metric
          value={formatLocalizedNumber(impact.totals.knowledgeEntries, locale)}
          label={t.admin.dashboard.knowledgeEntries}
          size="md"
        />
        <Metric
          value={formatLocalizedNumber(impact.totals.openGrievances, locale)}
          label={t.admin.grievances.title}
          size="md"
        />
      </div>

      {impact.villages.length === 0 ? (
        <p className="border border-outline/25 bg-surface p-5 text-[13px] leading-6 text-muted-foreground">
          {t.admin.impact.subtitle}
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {impact.villages.map((village) => (
            <section
              key={village.villageId}
              className="border-t border-outline/30 bg-surface-elevated p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-serif text-[1.2rem] font-semibold text-foreground">
                  {village.villageName}
                </h3>
                <MarkerBadge>
                  {t.admin.impact.avgRating}: {village.avgRating ?? "—"}
                </MarkerBadge>
              </div>

              <div className="mt-4">
                <ImpactBars
                  emptyLabel={t.admin.impact.subtitle}
                  series={[
                    { label: t.admin.dashboard.bookings, value: village.bookings },
                    {
                      label: t.admin.dashboard.visitors,
                      value: village.visitors,
                    },
                    {
                      label: t.admin.dashboard.verifiedOfferings,
                      value: village.verifiedExperiences + village.verifiedStays,
                    },
                    {
                      label: t.admin.dashboard.knowledgeEntries,
                      value: village.knowledgeEntries,
                    },
                  ]}
                />
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-4 border-t border-outline/20 pt-3 text-[12px]">
                <div>
                  <dt className="font-label text-muted-foreground">
                    {t.admin.dashboard.verifiedOfferings}
                  </dt>
                  <dd className="mt-1 font-mono text-foreground">
                    {village.verifiedExperiences + village.verifiedStays}
                  </dd>
                </div>
                <div>
                  <dt className="font-label text-muted-foreground">
                    {t.admin.mitras.village}
                  </dt>
                  <dd className="mt-1 font-mono text-foreground">{village.custodians}</dd>
                </div>
                <div>
                  <dt className="font-label text-muted-foreground">
                    {t.admin.impact.reviews}
                  </dt>
                  <dd className="mt-1 font-mono text-foreground">{village.reviews}</dd>
                </div>
              </dl>
            </section>
          ))}
        </div>
      )}

      <p className="mt-8 max-w-[70ch] border-l-2 border-gold pl-4 text-[11px] leading-5 text-muted-foreground">
        {t.admin.impact.subtitle}
      </p>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="IMPACT" />
      }
    >
      <Impact />
    </Suspense>
  );
}
