import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { AdminNav } from "@/components/shared/PortalNav";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { listGrievances } from "@/features/admin/repository";
import { GrievanceUpdateForm } from "@/features/admin/AdminForms";
import {
  EmptyState,
  RegistryList,
  RegistryRow,
  RegistrySection,
  StateChip,
} from "@/components/shared/Registry";

const CLOSED_STATES = ["resolved", "closed", "rejected"];

async function Grievances() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/grievances");
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const grievances = await listGrievances();

  const open = grievances.filter((item) => !CLOSED_STATES.includes(item.status)).length;

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <AdminNav />

      <RegistrySection
        eyebrow={t.admin.nav.grievances}
        title={t.admin.grievances.title}
        lead={t.admin.grievances.subtitle}
        count={open}
        actions={
          <p className="font-label text-muted-foreground">
            {open} open · {grievances.length - open} closed
          </p>
        }
      >
        {grievances.length === 0 ? (
          <EmptyState
            title={t.admin.grievances.title}
            body={t.admin.grievances.empty}
          />
        ) : (
          <RegistryList>
            {grievances.map((grievance) => (
              <RegistryRow
                key={grievance.id}
                reference={grievance.category.replace(/_/g, " ")}
                title={grievance.subject}
                subtitle={grievance.description}
                facts={[
                  {
                    label: t.admin.grievances.severity,
                    value: grievance.severity,
                  },
                  {
                    label: t.admin.grievances.reporter,
                    value: formatLocalizedDate(grievance.createdAt, locale),
                  },
                  ...(grievance.resolutionNotes
                    ? [
                        {
                          label: t.admin.grievances.notes,
                          value: grievance.resolutionNotes,
                          wide: true,
                        },
                      ]
                    : []),
                ]}
                status={
                  <StateChip
                    tone={CLOSED_STATES.includes(grievance.status) ? "closed" : "attention"}
                  >
                    {grievance.status.replace(/_/g, " ")}
                  </StateChip>
                }
                actions={
                  <div className="w-full max-w-xs md:w-64">
                    <GrievanceUpdateForm
                      grievanceId={grievance.id}
                      currentStatus={grievance.status}
                    />
                  </div>
                }
              />
            ))}
          </RegistryList>
        )}
      </RegistrySection>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="GRIEVANCES" />}>
      <Grievances />
    </Suspense>
  );
}
