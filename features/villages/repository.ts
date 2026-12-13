import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { Village } from "@/types/domain";
import { PRELIMINARY_PILOT_VILLAGES } from "./pilot-registry";

type VillageRow = Database["public"]["Tables"]["villages"]["Row"];

function mapVillageRow(row: VillageRow): Village {
  return {
    id: row.id,
    villageCode: row.village_code,
    slug: row.slug,
    nameEn: row.name_en,
    nameTa: row.name_ta,
    nameHi: row.name_hi,
    district: row.district,
    state: row.state,
    regionClassification: row.region_classification,
    latitude: row.latitude,
    longitude: row.longitude,
    taglineEn: row.tagline_en,
    taglineTa: row.tagline_ta,
    taglineHi: row.tagline_hi,
    heritageSummaryEn: row.heritage_summary_en,
    heritageSummaryTa: row.heritage_summary_ta,
    heritageSummaryHi: row.heritage_summary_hi,
    agriculturalUniquenessEn: row.agricultural_uniqueness_en,
    traditionalCrops: row.traditional_crops,
    traditionalCrafts: row.traditional_crafts,
    supportedLanguages: row.supported_languages,
    visitorGuidelines: row.visitor_guidelines,
    sustainabilityRestrictions: row.sustainability_restrictions,
    dailyVisitorCapacity: row.daily_visitor_capacity,
    seasonalAvailabilityNote: row.seasonal_availability_note,
    isPilot: row.is_pilot,
    isPublished: row.is_published,
    verificationStatus: row.verification_status,
    readinessNotes: row.readiness_notes,
    verifiedAt: row.verified_at,
  };
}

export interface VillageQueryResult {
  villages: Village[];
  source: "supabase" | "preliminary_baseline";
  note?: string;
}

export async function listPublishedVillages(): Promise<VillageQueryResult> {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return {
      villages: [...PRELIMINARY_PILOT_VILLAGES],
      source: "preliminary_baseline",
      note: "Supabase environment variables not yet configured; displaying documented preliminary pilot baseline.",
    };
  }

  const { data, error } = await supabase
    .from("villages")
    .select("*")
    .eq("is_published", true)
    .is("deleted_at", null)
    .order("village_code", { ascending: true });

  if (error || !data || data.length === 0) {
    return {
      villages: [...PRELIMINARY_PILOT_VILLAGES],
      source: "preliminary_baseline",
      note: error
        ? `Supabase query pending migration/seed (${error.message}); displaying documented preliminary pilot baseline.`
        : "Villages table is currently empty; run supabase/seed.sql to load pilot records into PostgreSQL.",
    };
  }

  return {
    villages: data.map(mapVillageRow),
    source: "supabase",
  };
}

export async function getPublishedVillageBySlug(
  slug: string
): Promise<{ village: Village | null; source: "supabase" | "preliminary_baseline" }> {
  const supabase = await createSupabaseServerClient();

  if (supabase) {
    const { data, error } = await supabase
      .from("villages")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .is("deleted_at", null)
      .maybeSingle();

    if (!error && data) {
      return { village: mapVillageRow(data), source: "supabase" };
    }
  }

  const fallback =
    PRELIMINARY_PILOT_VILLAGES.find((v) => v.slug === slug) ?? null;
  return { village: fallback, source: "preliminary_baseline" };
}
