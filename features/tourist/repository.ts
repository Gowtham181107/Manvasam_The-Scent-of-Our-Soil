import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type {
  Accommodation,
  Attraction,
  FoodOffering,
  MicroCircuit,
  VillageExperience,
} from "@/types/domain";

type ExperienceRow = Database["public"]["Tables"]["village_experiences"]["Row"];
type AccommodationRow = Database["public"]["Tables"]["accommodations"]["Row"];
type FoodRow = Database["public"]["Tables"]["food_offerings"]["Row"];
type AttractionRow = Database["public"]["Tables"]["attractions"]["Row"];
type CircuitRow = Database["public"]["Tables"]["micro_circuits"]["Row"];

export interface PublicCustodian {
  id: string;
  farmName: string | null;
  agriculturalSpeciality: string;
  languagesSpoken: string[];
  photographyAllowed: boolean;
  maxVisitorsPerSession: number | null;
}

export interface VillageBookingOptions {
  experiences: VillageExperience[];
  stays: Accommodation[];
  food: FoodOffering[];
  circuit: MicroCircuit | null;
  attractions: Attraction[];
  custodians: PublicCustodian[];
}

function mapExperience(row: ExperienceRow): VillageExperience {
  return {
    id: row.id,
    villageId: row.village_id,
    farmerId: row.farmer_id,
    slug: row.slug,
    titleEn: row.title_en,
    titleTa: row.title_ta,
    titleHi: row.title_hi,
    category: row.category,
    descriptionEn: row.description_en,
    descriptionTa: row.description_ta,
    descriptionHi: row.description_hi,
    durationHours: Number(row.duration_hours),
    maxParticipants: row.max_participants,
    pricePerPersonInr:
      row.price_per_person_inr === null ? null : Number(row.price_per_person_inr),
    isPriceVerified: row.is_price_verified,
    photographyAllowed: row.photography_allowed,
    requiresMitraTranslation: row.requires_mitra_translation,
    seasonalNotes: row.seasonal_notes,
    imageUrl: row.image_url,
    verificationStatus: row.verification_status,
    isActive: row.is_active,
  };
}

function mapStay(row: AccommodationRow): Accommodation {
  return {
    id: row.id,
    villageId: row.village_id,
    hostId: row.host_id,
    slug: row.slug,
    name: row.name,
    accommodationType: row.accommodation_type,
    description: row.description,
    maxGuests: row.max_guests,
    nightlyRateInr: row.nightly_rate_inr === null ? null : Number(row.nightly_rate_inr),
    isPriceVerified: row.is_price_verified,
    amenities: row.amenities,
    imageUrl: row.image_url,
    verificationStatus: row.verification_status,
    isActive: row.is_active,
  };
}

function mapFood(row: FoodRow): FoodOffering {
  return {
    id: row.id,
    villageId: row.village_id,
    hostUserId: row.host_user_id,
    name: row.name,
    mealType: row.meal_type,
    dietaryTags: row.dietary_tags,
    description: row.description,
    pricePerPersonInr:
      row.price_per_person_inr === null ? null : Number(row.price_per_person_inr),
    isPriceVerified: row.is_price_verified,
    imageUrl: row.image_url,
    verificationStatus: row.verification_status,
    isActive: row.is_active,
  };
}

function mapAttraction(row: AttractionRow): Attraction {
  return {
    id: row.id,
    villageId: row.village_id,
    name: row.name,
    category: row.category,
    description: row.description,
    distanceKm: row.distance_km === null ? null : Number(row.distance_km),
    estimatedTravelMinutes: row.estimated_travel_minutes,
    accessPermissionRequired: row.access_permission_required,
    accessNotes: row.access_notes,
    isAuthorizedForTourism: row.is_authorized_for_tourism,
    latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude),
  };
}

function mapCircuit(row: CircuitRow): MicroCircuit {
  return {
    id: row.id,
    villageId: row.village_id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    morningPlan: row.morning_plan,
    afternoonPlan: row.afternoon_plan,
    eveningPlan: row.evening_plan,
    nightPlan: row.night_plan,
    transportNotes: row.transport_notes,
    additionalPriceInr:
      row.additional_price_inr === null ? null : Number(row.additional_price_inr),
    isPriceVerified: row.is_price_verified,
    verificationStatus: row.verification_status,
    isActive: row.is_active,
  };
}

/**
 * Everything a tourist may book in one village.
 *
 * Row Level Security already hides unverified catalogue rows (migration
 * 202612140004), and the explicit filters keep the intent readable. Custodians
 * come from the curated view, never from farmer_profiles, so no internal field
 * can leak into a public page.
 */
export async function getVillageBookingOptions(
  villageId: string
): Promise<VillageBookingOptions> {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return {
      experiences: [],
      stays: [],
      food: [],
      circuit: null,
      attractions: [],
      custodians: [],
    };
  }

  const [experiences, stays, food, circuit, attractions, custodians] =
    await Promise.all([
      supabase
        .from("village_experiences")
        .select("*")
        .eq("village_id", villageId)
        .eq("is_active", true)
        .eq("verification_status", "verified")
        .is("deleted_at", null)
        .order("title_en", { ascending: true }),
      supabase
        .from("accommodations")
        .select("*")
        .eq("village_id", villageId)
        .eq("is_active", true)
        .eq("verification_status", "verified")
        .is("deleted_at", null)
        .order("name", { ascending: true }),
      supabase
        .from("food_offerings")
        .select("*")
        .eq("village_id", villageId)
        .eq("is_active", true)
        .eq("verification_status", "verified")
        .is("deleted_at", null)
        .order("name", { ascending: true }),
      supabase
        .from("micro_circuits")
        .select("*")
        .eq("village_id", villageId)
        .eq("is_active", true)
        .eq("verification_status", "verified")
        .order("title", { ascending: true })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("attractions")
        .select("*")
        .eq("village_id", villageId)
        .eq("is_authorized_for_tourism", true)
        .order("distance_km", { ascending: true }),
      supabase
        .from("village_custodian_public")
        .select("*")
        .eq("village_id", villageId),
    ]);

  return {
    experiences: (experiences.data ?? []).map(mapExperience),
    stays: (stays.data ?? []).map(mapStay),
    food: (food.data ?? []).map(mapFood),
    circuit: circuit.data ? mapCircuit(circuit.data) : null,
    attractions: (attractions.data ?? []).map(mapAttraction),
    custodians: (custodians.data ?? []).map((row) => ({
      id: row.id,
      farmName: row.farm_name,
      agriculturalSpeciality: row.agricultural_speciality,
      languagesSpoken: row.languages_spoken,
      photographyAllowed: row.photography_allowed,
      maxVisitorsPerSession: row.max_visitors_per_session,
    })),
  };
}

export interface PublishedExperience extends VillageExperience {
  villageNameEn: string;
  villageNameTa: string;
  villageSlug: string;
}

/**
 * Every verified, active experience across the published pilot villages — the
 * marketplace view.
 *
 * Two queries rather than an embedded join: the village list is already the
 * authoritative set of published villages, and filtering experiences by those
 * ids keeps the same visibility rules as the per-village page without depending
 * on how PostgREST infers the relationship.
 */
export async function listPublishedExperiences(): Promise<PublishedExperience[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: villages, error: villageError } = await supabase
    .from("villages")
    .select("id, slug, name_en, name_ta")
    .eq("is_published", true)
    .is("deleted_at", null);

  if (villageError || !villages || villages.length === 0) return [];

  const byId = new Map(villages.map((village) => [village.id, village]));

  const { data, error } = await supabase
    .from("village_experiences")
    .select("*")
    .in("village_id", villages.map((village) => village.id))
    .eq("is_active", true)
    .eq("verification_status", "verified")
    .is("deleted_at", null)
    .order("title_en", { ascending: true });

  if (error || !data) return [];

  return data.flatMap((row) => {
    const village = byId.get(row.village_id);
    if (!village) return [];
    return [
      {
        ...mapExperience(row),
        villageNameEn: village.name_en,
        villageNameTa: village.name_ta,
        villageSlug: village.slug,
      },
    ];
  });
}
