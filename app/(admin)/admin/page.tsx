import { Suspense } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedNumber } from "@/lib/i18n/format";
import { getImpactSummary, listPendingVerifications } from "@/features/admin/repository";

async function AdminDashboard() {
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [impact, pending] = await Promise.all([
    getImpactSummary(),
    listPendingVerifications(),
  ]);

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <PortalNav
        items={[
          { href: "/admin", label: t.admin.nav.dashboard },
          { href: "/admin/verifications", label: t.admin.nav.verifications },
          { href: "/admin/bookings", label: t.admin.nav.bookings },
          { href: "/admin/mitras", label: t.admin.nav.mitras },
          { href: "/admin/grievances", label: t.admin.nav.grievances },
        ]}
      />

      <h2 className="font-serif text-2xl font-bold text-foreground">
        {t.admin.dashboard.title}
      </h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        {t.admin.dashboard.subtitle}
      </p>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: t.admin.dashboard.bookings, value: impact.totals.bookings, href: "/admin/bookings" },
          { label: t.admin.dashboard.visitors, value: impact.totals.visitors, href: "/admin/bookings" },
          { label: t.admin.dashboard.verifiedOfferings, value: impact.totals.verifiedOfferings, href: "/admin/verifications" },
          { label: t.admin.dashboard.knowledgeEntries, value: impact.totals.knowledgeEntries, href: "/admin/verifications" },
        ].map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">{card.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-forest">
                {formatLocalizedNumber(card.value, locale)}
              </p>
              <Link
                href={card.href}
                className="mt-1 inline-block text-xs font-semibold text-forest hover:underline"
              >
                {t.admin.dashboard.viewAll} →
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.admin.dashboard.pendingVerifications}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            <p className="text-3xl font-bold text-terracotta-deep">{pending.length}</p>
            <Link
              href="/admin/verifications"
              className="mt-1 inline-block text-xs font-semibold text-forest hover:underline"
            >
              {t.admin.nav.verifications} →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.admin.dashboard.impact}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {impact.villages.map((village) => (
              <div
                key={village.villageId}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 last:border-0"
              >
                <span className="font-medium text-foreground">{village.villageName}</span>
                <span className="text-xs text-muted-foreground">
                  {village.bookings} {t.admin.dashboard.bookings.toLowerCase()} ·{" "}
                  {village.visitors} {t.admin.dashboard.visitors.toLowerCase()} ·{" "}
                  {village.verifiedExperiences + village.verifiedStays}{" "}
                  {t.admin.dashboard.verifiedOfferings.toLowerCase()} ·{" "}
                  {village.knowledgeEntries} {t.admin.dashboard.knowledgeEntries.toLowerCase()}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Verifying Administrator access…
        </div>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}
