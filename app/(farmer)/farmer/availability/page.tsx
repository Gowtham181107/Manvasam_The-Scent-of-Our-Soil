import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { FarmerNav } from "@/components/shared/PortalNav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { getFarmerWorkspace, listFarmerAvailability } from "@/features/farmers/repository";
import {
  AvailabilitySettingsForm,
  BlockDateForm,
  ReopenDateForm,
} from "@/features/farmers/FarmerForms";

async function FarmerAvailability() {
  await connection();
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer/availability"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getFarmerWorkspace(ctx.userId);

  const today = new Date();
  const horizon = new Date(today.getTime() + 90 * 24 * 60 * 60 * 1000);
  const blocks = workspace.farmerProfileId
    ? await listFarmerAvailability(
        workspace.farmerProfileId,
        today.toISOString().slice(0, 10),
        horizon.toISOString().slice(0, 10)
      )
    : [];

  const blocked = blocks.filter((block) => block.isBlocked);

  return (
    <PortalShell portalKey="farmer" user={ctx.profile}>
      <FarmerNav />

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">{t.farmer.availability.title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.farmer.availability.subtitle}</p>

      {!workspace.farmerProfileId ? (
        <Alert variant="warning">{t.farmer.dashboard.profileMissing}</Alert>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <AvailabilitySettingsForm
              maxVisitors={workspace.maxVisitorsPerSession}
              isAccepting={workspace.isAcceptingBookings}
            />
            <BlockDateForm />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t.farmer.availability.blockDate}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p className="mb-3 text-xs">{t.farmer.availability.note}</p>
              {blocked.length === 0 ? (
                <p>{t.farmer.availability.empty}</p>
              ) : (
                <ul className="space-y-2">
                  {blocked.map((block) => (
                    <li
                      key={block.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 last:border-0"
                    >
                      <span className="text-foreground">
                        {formatLocalizedDate(block.blockDate, locale)}
                      </span>
                      <span className="text-xs">{block.reason ?? "—"}</span>
                      <ReopenDateForm blockDate={block.blockDate} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="AVAILABILITY…" />}>
      <FarmerAvailability />
    </Suspense>
  );
}
