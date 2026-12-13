import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getPublishedVillageBySlug } from "@/features/villages/repository";
import { VillageDetailView } from "@/features/villages/VillageDetailView";
import { VillageOfferingSection } from "@/features/villages/VillageOfferingSection";
import { getVillageBookingOptions } from "@/features/tourist/repository";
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
  const options = await getVillageBookingOptions(village.id);

  return (
    <>
      <VillageDetailView village={village} dataSource={source} />
      <VillageOfferingSection
        villageId={village.id}
        slug={slug}
        locale={locale}
        options={options}
      />
    </>
  );
}

export default function VillagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-muted-foreground">
          Loading village profile…
        </div>
      }
    >
      <VillageDetailContent params={params} />
    </Suspense>
  );
}
