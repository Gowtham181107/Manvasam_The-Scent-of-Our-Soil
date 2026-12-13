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
import {
  getFarmerWorkspace,
  listFarmerAccommodations,
  listFarmerExperiences,
} from "@/features/farmers/repository";
import {
  AccommodationForm,
  ExperienceForm,
  ToggleExperienceForm,
} from "@/features/farmers/FarmerForms";

async function FarmerExperiences() {
  await connection();
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer/experiences"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getFarmerWorkspace(ctx.userId);
  const [experiences, stays] = await Promise.all([
    workspace.farmerProfileId
      ? listFarmerExperiences(workspace.farmerProfileId)
      : Promise.resolve([]),
    listFarmerAccommodations(ctx.userId),
  ]);

  return (
    <PortalShell portalKey="farmer" user={ctx.profile}>
      <FarmerNav />

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">{t.farmer.experiences.title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.farmer.experiences.subtitle}</p>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          {experiences.length === 0 ? (
            <Alert variant="info">{t.farmer.experiences.empty}</Alert>
          ) : (
            experiences.map((experience) => (
              <Card key={experience.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{experience.titleEn}</CardTitle>
                    <Badge variant={experience.verificationStatus === "verified" ? "forest" : "gold"}>
                      {experience.verificationStatus.replace(/_/g, " ")}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  <p>{experience.descriptionEn}</p>
                  <p className="mt-2 text-xs">
                    {experience.durationHours}h · {experience.maxParticipants ?? "—"} ·{" "}
                    {experience.pricePerPersonInr === null
                      ? "price not set"
                      : `₹${experience.pricePerPersonInr}`}
                  </p>
                  {experience.verificationStatus !== "verified" ? (
                    <p className="mt-1 text-xs font-semibold text-terracotta-deep">
                      {t.farmer.experiences.pendingNote}
                    </p>
                  ) : null}
                  <div className="mt-3">
                    <ToggleExperienceForm
                      experienceId={experience.id}
                      isActive={experience.isActive}
                    />
                  </div>
                </CardContent>
              </Card>
            ))
          )}

          {stays.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Your stays</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                {stays.map((stay) => (
                  <div key={stay.id} className="flex items-center justify-between gap-2">
                    <span>{stay.name}</span>
                    <Badge variant={stay.verificationStatus === "verified" ? "forest" : "gold"}>
                      {stay.verificationStatus.replace(/_/g, " ")}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <ExperienceForm />
          <AccommodationForm />
        </div>
      </div>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="EXPERIENCES…" />}>
      <FarmerExperiences />
    </Suspense>
  );
}
