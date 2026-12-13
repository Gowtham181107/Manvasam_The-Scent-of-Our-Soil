import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublishedVillageBySlug } from "@/features/villages/repository";
import { VillageDetailView } from "@/features/villages/VillageDetailView";
import { VillageOfferingSection } from "@/features/villages/VillageOfferingSection";
import { getVillageBookingOptions } from "@/features/tourist/repository";
import { listPublishedKnowledgeForVillage } from "@/features/knowledge/repository";
import { getServerLocale } from "@/lib/i18n/locale-cookie";

async function VillageDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { village, source } = await getPublishedVillageBySlug(slug);

  if (!village) {
    notFound();
  }

  const locale = await getServerLocale();
  const [options, knowledge] = await Promise.all([
    getVillageBookingOptions(village.id),
    listPublishedKnowledgeForVillage(village.id),
  ]);

  const counts = {
    experiences: options.experiences.length,
    stays: options.stays.length,
    food: options.food.length,
    knowledge: knowledge.length,
  };

  return (
    <>
      <VillageDetailView
        village={village}
        dataSource={source}
        circuit={options.circuit}
        counts={counts}
        food={options.food}
        attractions={options.attractions}
      />
      <VillageOfferingSection
        slug={slug}
        locale={locale}
        options={options}
        knowledge={knowledge}
      />
    </>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { village } = await getPublishedVillageBySlug(slug);
  if (!village) return { title: "Village" };
  return {
    title: village.nameEn,
    description: village.heritageSummaryEn,
  };
}

export default function VillagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="VILLAGE" />
      }
    >
      <VillageDetailContent params={params} />
    </Suspense>
  );
}
