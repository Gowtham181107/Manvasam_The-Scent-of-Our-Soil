import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import type { Metadata } from "next";
import { listPublishedExperiences } from "@/features/tourist/repository";
import { listPublishedVillages } from "@/features/villages/repository";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { ExperienceMarketplaceView } from "@/features/tourist/ExperienceMarketplaceView";

export const metadata: Metadata = {
  title: "Experiences",
  description:
    "Seed treatment, millet trails, grain storage and responsible honey learning, verified with the Tamil Nadu farming families who lead them.",
};

async function Marketplace() {
  const [experiences, villages, locale] = await Promise.all([
    listPublishedExperiences(),
    listPublishedVillages(),
    getServerLocale(),
  ]);

  const villageOptions = villages.villages.map((village) => ({
    slug: village.slug,
    name:
      locale === "ta"
        ? village.nameTa
        : locale === "hi"
          ? village.nameHi
          : village.nameEn,
  }));

  return (
    <ExperienceMarketplaceView
      experiences={experiences}
      villageOptions={villageOptions}
    />
  );
}

export default function ExperiencesPage() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="EXPERIENCES" />
      }
    >
      <Marketplace />
    </Suspense>
  );
}
