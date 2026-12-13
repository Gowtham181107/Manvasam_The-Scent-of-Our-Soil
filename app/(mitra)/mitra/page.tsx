import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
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
  await connection();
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

      <div className="mb-10 max-w-[65ch]">
        <p className="font-label text-terracotta-deep">{t.mitra.dashboard.village}</p>
        <h2 className="mt-2 font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
          {t.mitra.dashboard.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t.mitra.dashboard.subtitle}
        </p>
      </div>

      {!workspace.mitraProfileId ? (
        <Alert variant="warning" className="mb-8">
          {t.mitra.dashboard.profileMissing}
        </Alert>
      ) : null}

      {/* Assignment counts as one rule of mono figures. */}
      <div className="grid grid-cols-3 gap-8 border-y border-border py-6">
        <Link href="/mitra/assignments" className="group block">
          <p className="font-label text-muted-foreground">{t.mitra.dashboard.pending}</p>
          <p className="mt-2 font-metric text-terracotta-deep transition-botanical group-hover:text-terracotta">
            {counts.pending}
          </p>
        </Link>
        <div>
          <p className="font-label text-muted-foreground">{t.mitra.dashboard.active}</p>
          <p className="mt-2 font-metric text-forest">{counts.active}</p>
        </div>
        <div>
          <p className="font-label text-muted-foreground">{t.mitra.dashboard.completed}</p>
          <p className="mt-2 font-metric text-foreground">{counts.completed}</p>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Assigned work leads — it is the Mitra's whole job. */}
        <section className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
            <h3 className="font-serif text-[1.35rem] font-semibold text-foreground">
              {t.mitra.assignments.title}
            </h3>
            <Link
              href="/mitra/assignments"
              className="font-label text-terracotta-deep transition-botanical hover:text-terracotta"
            >
              {t.mitra.nav.assignments} →
            </Link>
          </div>

          {counts.pending + counts.active === 0 ? (
            <p className="mt-6 max-w-[55ch] text-sm leading-6 text-muted-foreground">
              {t.mitra.assignments.empty}
            </p>
          ) : (
            <p className="mt-6 max-w-[55ch] text-sm leading-6 text-muted-foreground">
              {counts.pending} {t.mitra.dashboard.pending.toLowerCase()} ·{" "}
              {counts.active} {t.mitra.dashboard.active.toLowerCase()}
            </p>
          )}
        </section>

        {/* Readiness facts on hairlines. */}
        <aside className="lg:col-span-5 lg:border-l lg:border-border lg:pl-10">
          <h3 className="border-b border-border pb-3 font-serif text-[1.35rem] font-semibold text-foreground">
            {t.mitra.dashboard.availability}
          </h3>

          <dl className="mt-4 space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.mitra.dashboard.village}</dt>
              <dd className="text-sm text-foreground">{workspace.villageName ?? "—"}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.mitra.dashboard.languages}</dt>
              <dd className="text-sm text-foreground">
                {workspace.languagesSpoken.join(", ") || "—"}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.mitra.dashboard.transport}</dt>
              <dd className="font-label text-foreground">
                {workspace.transportCapable ? t.mitra.dashboard.yes : t.mitra.dashboard.no}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.mitra.dashboard.firstAid}</dt>
              <dd className="font-label text-foreground">
                {workspace.firstAidTrained ? t.mitra.dashboard.yes : t.mitra.dashboard.no}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="font-label text-muted-foreground">{t.mitra.dashboard.availability}</dt>
              <dd>
                <Badge variant={workspace.isActiveMitra ? "forest" : "gold"}>
                  {workspace.availabilityStatus ?? "unknown"}
                </Badge>
              </dd>
            </div>
          </dl>
        </aside>
      </div>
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
