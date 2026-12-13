import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { AdminNav } from "@/components/shared/PortalNav";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { listMitraOptions } from "@/features/admin/repository";
import {
  EmptyState,
  RegistryList,
  RegistryRow,
  RegistrySection,
  StateChip,
} from "@/components/shared/Registry";

async function Mitras() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/mitras");
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const mitras = await listMitraOptions();

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <AdminNav />

      <RegistrySection
        eyebrow={t.admin.nav.mitras}
        title={t.admin.mitras.title}
        lead={t.admin.mitras.subtitle}
        count={mitras.length}
      >
        {mitras.length === 0 ? (
          <EmptyState title={t.admin.mitras.title} body={t.admin.mitras.empty} />
        ) : (
          <RegistryList>
            {mitras.map((mitra) => (
              <RegistryRow
                key={mitra.id}
                reference={t.admin.mitras.village}
                title={mitra.name}
                subtitle={mitra.villageName ?? undefined}
                facts={[
                  {
                    label: t.admin.mitras.languages,
                    value: mitra.languages.length > 0 ? mitra.languages.join(", ") : "—",
                  },
                  {
                    label: t.admin.mitras.activeAssignments,
                    value: mitra.activeAssignments,
                  },
                ]}
                status={
                  <StateChip tone={mitra.isActive ? "active" : "closed"}>
                    {mitra.isActive ? t.admin.mitras.active : t.admin.mitras.inactive}
                  </StateChip>
                }
              />
            ))}
          </RegistryList>
        )}
      </RegistrySection>

      <p className="mt-8 max-w-[70ch] border-l-2 border-gold pl-3 text-[11px] leading-5 text-muted-foreground">
        {t.admin.mitras.subtitle}
      </p>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="MITRAS" />}>
      <Mitras />
    </Suspense>
  );
}
