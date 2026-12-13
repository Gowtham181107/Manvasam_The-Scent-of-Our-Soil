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
import { listMitraOptions } from "@/features/admin/repository";

async function Mitras() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/mitras");
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const mitras = await listMitraOptions();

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

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">{t.admin.mitras.title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.admin.mitras.subtitle}</p>

      {mitras.length === 0 ? (
        <Alert variant="info">{t.admin.mitras.empty}</Alert>
      ) : (
        <div className="space-y-3">
          {mitras.map((mitra) => (
            <Card key={mitra.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{mitra.name}</CardTitle>
                  <Badge variant={mitra.isActive ? "forest" : "neutral"}>
                    {mitra.isActive ? t.admin.mitras.active : t.admin.mitras.inactive}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>
                  {t.admin.mitras.village}: {mitra.villageName ?? "—"}
                </p>
                <p>
                  {t.admin.mitras.languages}: {mitra.languages.join(", ") || "—"}
                </p>
                <p>
                  {t.admin.mitras.activeAssignments}: {mitra.activeAssignments}
                </p>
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
          Loading Mitras…
        </div>
      }
    >
      <Mitras />
    </Suspense>
  );
}
