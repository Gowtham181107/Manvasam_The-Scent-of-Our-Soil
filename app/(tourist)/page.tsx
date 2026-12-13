import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { listPublishedVillages } from "@/features/villages/repository";
import { TouristHomeView } from "@/features/villages/TouristHomeView";
import { isSupabaseConfigured } from "@/lib/env";

async function TouristHomeContent() {
  const { villages, source, note } = await listPublishedVillages();
  const configured = isSupabaseConfigured();

  return (
    <TouristHomeView
      villages={villages}
      dataSource={source}
      dataNote={note}
      supabaseConfigured={configured}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="MANVASAM" />
      }
    >
      <TouristHomeContent />
    </Suspense>
  );
}
