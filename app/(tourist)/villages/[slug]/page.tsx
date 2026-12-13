import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getPublishedVillageBySlug } from "@/features/villages/repository";
import { VillageDetailView } from "@/features/villages/VillageDetailView";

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

  return <VillageDetailView village={village} dataSource={source} />;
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
