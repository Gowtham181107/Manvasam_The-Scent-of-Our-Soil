import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { listPendingVerifications } from "@/features/admin/repository";
import { VerificationDecisionForm } from "@/features/admin/AdminForms";

async function Verifications() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/verifications");
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const items = await listPendingVerifications();

  const kindLabel: Record<string, string> = {
    farmer: t.admin.verifications.farmer,
    host: t.admin.verifications.host,
    mitra: t.admin.verifications.mitra,
    experience: t.admin.verifications.experience,
    accommodation: t.admin.verifications.accommodation,
    food: t.admin.verifications.food,
    knowledge: t.admin.verifications.knowledge,
  };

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

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
        {t.admin.verifications.title}
      </h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        {t.admin.verifications.subtitle}
      </p>

      {items.length === 0 ? (
        <Alert variant="info">{t.admin.verifications.empty}</Alert>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={`${item.kind}-${item.id}`}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{item.title}</CardTitle>
                  <Badge variant="gold">{kindLabel[item.kind] ?? item.kind}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>{item.subtitle ?? "—"}</p>
                <p className="text-xs">
                  {t.admin.verifications.submitted}: {formatLocalizedDate(item.submittedAt, locale)} ·{" "}
                  {item.status.replace(/_/g, " ")}
                </p>
                <div className="mt-3">
                  <VerificationDecisionForm kind={item.kind} id={item.id} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading the verification queue…
        </div>
      }
    >
      <Verifications />
    </Suspense>
  );
}
