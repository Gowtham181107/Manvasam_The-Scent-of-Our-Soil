import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import type { Metadata } from "next";
import { listPublishedVillages } from "@/features/villages/repository";
import { getVillageBookingOptions } from "@/features/tourist/repository";
import { listPublishedKnowledgeForVillage } from "@/features/knowledge/repository";
import { VillageDiscoveryView, type VillageChapter } from "@/features/villages/VillageDiscoveryView";

export const metadata: Metadata = {
  title: "Pilot villages",
  description:
    "Kalrayan Hills, Sitheri Hills and Raghunathapuram: the three Tamil Nadu pilot villages where MANVASAM begins.",
};

async function DiscoveryContent() {
  const { villages, source, note } = await listPublishedVillages();

  // One round of queries per village: the catalogue each village may book, plus
  // the knowledge it has agreed to publish. Nothing here is estimated.
  const chapters: VillageChapter[] = await Promise.all(
    villages.map(async (village) => {
      const [options, knowledge] = await Promise.all([
        getVillageBookingOptions(village.id),
        listPublishedKnowledgeForVillage(village.id),
      ]);

      return {
        village,
        counts: {
          experiences: options.experiences.length,
          stays: options.stays.length,
          food: options.food.length,
          knowledge: knowledge.length,
        },
        hasCircuit: options.circuit !== null,
      };
    })
  );

  return <VillageDiscoveryView chapters={chapters} dataSource={source} dataNote={note} />;
}

export default function VillagesPage() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="PILOT VILLAGES" />
      }
    >
      <DiscoveryContent />
    </Suspense>
  );
}
