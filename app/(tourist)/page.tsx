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
        <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-muted-foreground">
          Loading MANVASAM pilot registry…
        </div>
      }
    >
      <TouristHomeContent />
    </Suspense>
  );
}
