import { Suspense } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import {
  getMitraWorkspace,
  listMitraAssignments,
  summariseAssignments,
} from "@/features/mitra/repository";

async function MitraDashboard() {
  const ctx = await requirePortalRole(
    ["mitra", "field_admin", "super_admin"],
    "/mitra"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getMitraWorkspace(ctx.userId);
  const assignments = workspace.mitraProfileId
    ? await listMitraAssignments(workspace.mitraProfileId)
    : [];
  const counts = summariseAssignments(assignments);

  return (
    <PortalShell portalKey="mitra" user={ctx.profile}>
      <PortalNav
        items={[
          { href: "/mitra", label: t.mitra.nav.dashboard },
          { href: "/mitra/assignments", label: t.mitra.nav.assignments },
        ]}
      />

      <h2 className="font-serif text-2xl font-bold text-foreground">
        {t.mitra.dashboard.title}
      </h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        {t.mitra.dashboard.subtitle}
      </p>

      {!workspace.mitraProfileId ? (
        <Alert variant="warning" className="mb-6">
          {t.mitra.dashboard.profileMissing}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {t.mitra.dashboard.pending}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-terracotta-deep">{counts.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {t.mitra.dashboard.active}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-forest">{counts.active}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {t.mitra.dashboard.completed}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-foreground">{counts.completed}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>{t.mitra.dashboard.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            <span className="font-semibold text-foreground">{t.mitra.dashboard.village}:</span>{" "}
            {workspace.villageName ?? "—"}
          </p>
          <p>
            <span className="font-semibold text-foreground">{t.mitra.dashboard.languages}:</span>{" "}
            {workspace.languagesSpoken.join(", ") || "—"}
          </p>
          <p>
            <span className="font-semibold text-foreground">{t.mitra.dashboard.transport}:</span>{" "}
            {workspace.transportCapable ? t.mitra.dashboard.yes : t.mitra.dashboard.no}
          </p>
          <p>
            <span className="font-semibold text-foreground">{t.mitra.dashboard.firstAid}:</span>{" "}
            {workspace.firstAidTrained ? t.mitra.dashboard.yes : t.mitra.dashboard.no}
          </p>
          <p>
            <span className="font-semibold text-foreground">{t.mitra.dashboard.availability}:</span>{" "}
            <Badge variant={workspace.isActiveMitra ? "forest" : "gold"}>
              {workspace.availabilityStatus ?? "unknown"}
            </Badge>
          </p>
          <Link
            href="/mitra/assignments"
            className="inline-block text-xs font-semibold text-forest hover:underline"
          >
            {t.mitra.nav.assignments} →
          </Link>
        </CardContent>
      </Card>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading your assignments…
        </div>
      }
    >
      <MitraDashboard />
    </Suspense>
  );
}
