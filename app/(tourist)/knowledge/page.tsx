import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import type { Metadata } from "next";
import { listPublishedKnowledge } from "@/features/knowledge/repository";
import { listPublishedVillages } from "@/features/villages/repository";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { KnowledgeArchiveView } from "@/features/knowledge/KnowledgeArchiveView";

export const metadata: Metadata = {
  title: "Living knowledge",
  description:
    "Tamil Nadu agricultural knowledge recorded with community consent, published only at the level each custodian permitted.",
};

async function Archive() {
  const [entries, villages, locale] = await Promise.all([
    listPublishedKnowledge(),
    listPublishedVillages(),
    getServerLocale(),
  ]);

  const villageIndex = villages.villages.map((village) => ({
    slug: village.slug,
    name:
      locale === "ta"
        ? village.nameTa
        : locale === "hi"
          ? village.nameHi
          : village.nameEn,
    count: entries.filter((entry) => entry.villageSlug === village.slug).length,
  }));

  return <KnowledgeArchiveView entries={entries} villages={villageIndex} />;
}

export default function KnowledgePage() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="LIVING KNOWLEDGE" />
      }
    >
      <Archive />
    </Suspense>
  );
}
