import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">{t.admin.impact.title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.admin.impact.subtitle}</p>

      <div className="grid gap-4 md:grid-cols-2">
        {impact.villages.map((village) => (
          <Card key={village.villageId}>
            <CardHeader>
              <CardTitle className="text-base">{village.villageName}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm text-muted-foreground">
              <p>
                {t.admin.dashboard.bookings}: {formatLocalizedNumber(village.bookings, locale)} ·{" "}
                {t.admin.dashboard.visitors}: {formatLocalizedNumber(village.visitors, locale)}
              </p>
              <p>
                {t.admin.dashboard.verifiedOfferings}:{" "}
                {village.verifiedExperiences + village.verifiedStays} ·{" "}
                {t.admin.dashboard.knowledgeEntries}: {village.knowledgeEntries}
              </p>
              <p>
                {t.admin.mitras.village}: {village.custodians} verified custodians
              </p>
              <p>
                {t.admin.impact.reviews}: {village.reviews} · {t.admin.impact.avgRating}:{" "}
                {village.avgRating ?? "—"}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading impact…
        </div>
      }
    >
      <Impact />
    </Suspense>
  );
}
