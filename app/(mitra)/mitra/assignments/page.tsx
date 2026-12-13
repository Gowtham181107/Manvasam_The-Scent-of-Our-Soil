import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { getMitraWorkspace, listMitraAssignments } from "@/features/mitra/repository";

async function MitraAssignments() {
  await connection();
  const ctx = await requirePortalRole(
    ["mitra", "field_admin", "super_admin"],
    "/mitra/assignments"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getMitraWorkspace(ctx.userId);
  const assignments = workspace.mitraProfileId
    ? await listMitraAssignments(workspace.mitraProfileId)
    : [];

  return (
    <PortalShell portalKey="mitra" user={ctx.profile}>
      <PortalNav
        items={[
          { href: "/mitra", label: t.mitra.nav.dashboard },
          { href: "/mitra/assignments", label: t.mitra.nav.assignments },
        ]}
      />

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
        {t.mitra.assignments.title}
      </h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        {t.mitra.assignments.subtitle}
      </p>

      {assignments.length === 0 ? (
        <Alert variant="info">{t.mitra.assignments.empty}</Alert>
      ) : (
        <div className="space-y-4">
          {assignments.map((assignment) => (
            <Card key={assignment.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    {assignment.bookingReference}
                  </CardTitle>
                  <Badge
                    variant={
                      assignment.status === "completed"
                        ? "forest"
                        : assignment.status === "rejected"
                          ? "neutral"
                          : "gold"
                    }
                  >
                    {assignment.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>
                  {assignment.arrivalDate
                    ? formatLocalizedDate(assignment.arrivalDate, locale)
                    : "—"}
                  {" → "}
                  {assignment.departureDate
                    ? formatLocalizedDate(assignment.departureDate, locale)
                    : "—"}
                  {" · "}
                  {assignment.visitorCount ?? 0} {t.mitra.assignments.visitors}
                </p>
                <p>
                  {t.mitra.assignments.language}:{" "}
                  {assignment.languageAssistanceRequired
                    ? assignment.preferredLanguage
                    : "—"}
                </p>
                <Link
                  href={`/mitra/assignments/${assignment.bookingReference}`}
                  className="mt-2 inline-block text-xs font-semibold text-forest hover:underline"
                >
                  {t.mitra.assignments.title} →
                </Link>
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
          Loading assignments…
        </div>
      }
    >
      <MitraAssignments />
    </Suspense>
  );
}
