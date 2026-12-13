import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { FarmerNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { getFarmerWorkspace } from "@/features/farmers/repository";
import {
  listConsentAgreements,
  listKnowledgeEntriesForCustodian,
} from "@/features/knowledge/repository";
import { KnowledgeEntryForm, WithdrawKnowledgeForm } from "@/features/knowledge/KnowledgeForms";

async function FarmerKnowledge() {
  await connection();
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer/knowledge"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [workspace, entries, consents] = await Promise.all([
    getFarmerWorkspace(ctx.userId),
    listKnowledgeEntriesForCustodian(),
    listConsentAgreements(),
  ]);

  return (
    <PortalShell portalKey="farmer" user={ctx.profile}>
      <FarmerNav />

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">{t.farmer.knowledge.title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.farmer.knowledge.subtitle}</p>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {entries.length === 0 ? (
            <Alert variant="info">{t.farmer.knowledge.empty}</Alert>
          ) : (
            entries.map((entry) => (
              <Card key={entry.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{entry.titleEn}</CardTitle>
                    <Badge variant={entry.isPublished ? "forest" : "gold"}>
                      {entry.permissionLevel}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <p>{entry.summary}</p>
                  <p className="mt-2 text-xs">
                    {t.farmer.knowledge.attribution}: {entry.attributionName} ·{" "}
                    {formatLocalizedDate(entry.createdAt, locale)}
                  </p>
                  {!entry.isPublished ? (
                    <p className="mt-1 text-xs font-semibold text-terracotta-deep">
                      {t.farmer.knowledge.pendingNote}
                    </p>
                  ) : null}
                  {entry.withdrawnAt ? null : <WithdrawKnowledgeForm entryId={entry.id} />}
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div>
          {workspace.villageId ? (
            <KnowledgeEntryForm
              villageId={workspace.villageId}
              consents={consents.map((consent) => ({
                id: consent.id,
                scopeSummary: consent.scopeSummary,
                agreementType: consent.agreementType,
              }))}
            />
          ) : (
            <Alert variant="warning">{t.farmer.dashboard.profileMissing}</Alert>
          )}
        </div>
      </div>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="KNOWLEDGE…" />}>
      <FarmerKnowledge />
    </Suspense>
  );
}
