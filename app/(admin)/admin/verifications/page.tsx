import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { AdminNav } from "@/components/shared/PortalNav";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { listPendingVerifications } from "@/features/admin/repository";
import { VerificationDecisionForm } from "@/features/admin/AdminForms";
import {
  EmptyState,
  RegistryList,
  RegistryRow,
  RegistrySection,
  StateChip,
} from "@/components/shared/Registry";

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
      <AdminNav />

      <RegistrySection
        eyebrow={t.admin.nav.verifications}
        title={t.admin.verifications.title}
        lead={t.admin.verifications.subtitle}
        count={items.length}
      >
        {items.length === 0 ? (
          <EmptyState
            title={t.admin.verifications.title}
            body={t.admin.verifications.empty}
          />
        ) : (
          <RegistryList>
            {items.map((item) => (
              <RegistryRow
                key={`${item.kind}-${item.id}`}
                reference={kindLabel[item.kind] ?? item.kind}
                title={item.title}
                subtitle={item.subtitle ?? undefined}
                facts={[
                  {
                    label: t.admin.verifications.submitted,
                    value: formatLocalizedDate(item.submittedAt, locale),
                  },
                  {
                    label: t.status.accountStatus,
                    value: item.status.replace(/_/g, " "),
                  },
                ]}
                status={
                  <StateChip tone="waiting">
                    {t.villages.verificationBadge.pending_verification}
                  </StateChip>
                }
                actions={
                  <div className="w-full max-w-xs md:w-64">
                    <VerificationDecisionForm kind={item.kind} id={item.id} />
                  </div>
                }
              />
            ))}
          </RegistryList>
        )}
      </RegistrySection>

      <p className="mt-8 max-w-[70ch] border-l-2 border-gold pl-3 text-[11px] leading-5 text-muted-foreground">
        {t.admin.verifications.subtitle}
      </p>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="THE VERIFICATION QUEUE" />}>
      <Verifications />
    </Suspense>
  );
}
