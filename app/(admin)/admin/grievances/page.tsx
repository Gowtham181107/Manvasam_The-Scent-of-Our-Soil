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
import { listGrievances } from "@/features/admin/repository";
import { GrievanceUpdateForm } from "@/features/admin/AdminForms";

async function Grievances() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/grievances");
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const grievances = await listGrievances();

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
        {t.admin.grievances.title}
      </h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        {t.admin.grievances.subtitle}
      </p>

      {grievances.length === 0 ? (
        <Alert variant="info">{t.admin.grievances.empty}</Alert>
      ) : (
        <div className="space-y-4">
          {grievances.map((grievance) => (
            <Card key={grievance.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{grievance.subject}</CardTitle>
                  <Badge variant={grievance.status === "resolved" ? "forest" : "gold"}>
                    {grievance.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>{grievance.description}</p>
                <p className="mt-1 text-xs">
                  {grievance.category} · {t.admin.grievances.severity}: {grievance.severity} ·{" "}
                  {formatLocalizedDate(grievance.createdAt, locale)}
                </p>
                {grievance.resolutionNotes ? (
                  <p className="mt-1 text-xs">
                    {t.admin.grievances.notes}: {grievance.resolutionNotes}
                  </p>
                ) : null}
                <div className="mt-3">
                  <GrievanceUpdateForm
                    grievanceId={grievance.id}
                    currentStatus={grievance.status}
                  />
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
          Loading grievances…
        </div>
      }
    >
      <Grievances />
    </Suspense>
  );
}
