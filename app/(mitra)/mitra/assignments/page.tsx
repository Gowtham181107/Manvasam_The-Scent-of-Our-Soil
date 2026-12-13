import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PortalShell } from "@/components/shared/PortalShell";
import { MitraNav } from "@/components/shared/PortalNav";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import {
  getMitraWorkspace,
  listMitraAssignments,
  summariseAssignments,
} from "@/features/mitra/repository";
import { Metric } from "@/components/shared/Editorial";
import {
  EmptyState,
  RegistryList,
  RegistryRow,
  RegistrySection,
  StateChip,
} from "@/components/shared/Registry";

function tone(status: string) {
  if (status === "completed") return "closed" as const;
  if (status === "in_progress" || status === "accepted") return "active" as const;
  if (status === "rejected" || status === "reassigned") return "neutral" as const;
  return "waiting" as const;
}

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
  const counts = summariseAssignments(assignments);

  return (
    <PortalShell portalKey="mitra" user={ctx.profile}>
      <MitraNav />

      {!workspace.mitraProfileId ? (
        <Alert variant="warning" className="mb-6">
          {t.mitra.dashboard.profileMissing}
        </Alert>
      ) : null}

      <RegistrySection
        eyebrow={t.mitra.nav.assignments}
        title={t.mitra.assignments.title}
        lead={t.mitra.assignments.subtitle}
        count={assignments.length}
      >
        <div className="grid grid-cols-3 gap-6 border-b border-outline/25 py-5">
          <Metric value={counts.pending} label={t.mitra.dashboard.pending} size="sm" />
          <Metric value={counts.active} label={t.mitra.dashboard.active} size="sm" />
          <Metric value={counts.completed} label={t.mitra.dashboard.completed} size="sm" />
        </div>

        {assignments.length === 0 ? (
          <EmptyState title={t.mitra.assignments.title} body={t.mitra.assignments.empty} />
        ) : (
          <RegistryList>
            {assignments.map((assignment) => (
              <RegistryRow
                key={assignment.id}
                reference={assignment.bookingReference}
                title={
                  assignment.arrivalDate
                    ? `${formatLocalizedDate(assignment.arrivalDate, locale)} → ${
                        assignment.departureDate
                          ? formatLocalizedDate(assignment.departureDate, locale)
                          : "—"
                      }`
                    : t.mitra.assignments.title
                }
                subtitle={
                  assignment.languageAssistanceRequired
                    ? `${t.mitra.assignments.language}: ${assignment.preferredLanguage}`
                    : undefined
                }
                facts={[
                  {
                    label: t.mitra.assignments.visitors,
                    value: assignment.visitorCount ?? 0,
                  },
                  {
                    label: t.mitra.assignments.meetingPoint,
                    value: assignment.meetingPoint ?? "—",
                  },
                ]}
                status={
                  <StateChip tone={tone(assignment.status)}>
                    {assignment.status.replace(/_/g, " ")}
                  </StateChip>
                }
                actions={
                  <Link
                    href={`/mitra/assignments/${assignment.bookingReference}`}
                    className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-outline/40 px-4 text-[12px] font-semibold text-foreground transition-colors hover:border-emerald-canopy hover:text-emerald-canopy"
                  >
                    {t.mitra.assignments.title}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                }
              />
            ))}
          </RegistryList>
        )}
      </RegistrySection>

      <p className="mt-8 max-w-[70ch] border-l-2 border-gold pl-3 text-[11px] leading-5 text-muted-foreground">
        {t.mitra.dashboard.subtitle}
      </p>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="ASSIGNMENTS" />}>
      <MitraAssignments />
    </Suspense>
  );
}
