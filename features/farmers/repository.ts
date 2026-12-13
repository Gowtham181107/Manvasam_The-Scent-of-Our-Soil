import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { failure, success, type DataResult } from "@/lib/data/result";
import { listVisibleBookings } from "@/features/bookings/repository";
import type { Database } from "@/types/database";
import type {
  Accommodation,
  AvailabilityBlock,
  Booking,
  VillageExperience,
  VerificationStatus,
} from "@/types/domain";

type ExperienceRow = Database["public"]["Tables"]["village_experiences"]["Row"];
type AccommodationRow = Database["public"]["Tables"]["accommodations"]["Row"];
type AvailabilityRow = Database["public"]["Tables"]["availability_blocks"]["Row"];
type ExperienceInsert = Database["public"]["Tables"]["village_experiences"]["Insert"];
type AccommodationInsert = Database["public"]["Tables"]["accommodations"]["Insert"];

export interface FarmerWorkspace {
  farmerProfileId: string | null;
  hostProfileId: string | null;
  villageId: string | null;
  villageName: string | null;
  villageCapacity: number | null;
  farmName: string | null;
  verificationStatus: VerificationStatus | null;
  maxVisitorsPerSession: number | null;
  isAcceptingBookings: boolean;
}

function mapExperienceRow(row: ExperienceRow): VillageExperience {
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
    pricePerPersonInr: row.price_per_person_inr === null ? null : Number(row.price_per_person_inr),
    isPriceVerified: row.is_price_verified,
    photographyAllowed: row.photography_allowed,
    requiresMitraTranslation: row.requires_mitra_translation,
    seasonalNotes: row.seasonal_notes,
    imageUrl: row.image_url,
    verificationStatus: row.verification_status,
    isActive: row.is_active,
  };
}

function mapAccommodationRow(row: AccommodationRow): Accommodation {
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

function mapAvailabilityRow(row: AvailabilityRow): AvailabilityBlock {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    blockDate: row.block_date,
    isBlocked: row.is_blocked,
    remainingCapacity: row.remaining_capacity,
    reason: row.reason,
    createdBy: row.created_by,
  };
}

/**
 * The signed-in custodian's own workspace. Row Level Security limits every
 * query here to the caller's rows; the explicit user_id filter documents intent.
 */
export async function getFarmerWorkspace(userId: string): Promise<FarmerWorkspace> {
  const empty: FarmerWorkspace = {
    farmerProfileId: null,
    hostProfileId: null,
    villageId: null,
    villageName: null,
    villageCapacity: null,
    farmName: null,
    verificationStatus: null,
    maxVisitorsPerSession: null,
    isAcceptingBookings: false,
  };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return empty;

  const [{ data: farmer }, { data: host }] = await Promise.all([
    supabase
      .from("farmer_profiles")
      .select(
        "id, village_id, farm_name, verification_status, max_visitors_per_session, is_accepting_bookings"
      )
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("host_profiles")
      .select("id")
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  if (!farmer) {
    return { ...empty, hostProfileId: host?.id ?? null };
  }

  const { data: village } = await supabase
    .from("villages")
    .select("name_en, daily_visitor_capacity")
    .eq("id", farmer.village_id)
    .maybeSingle();

  return {
    farmerProfileId: farmer.id,
    hostProfileId: host?.id ?? null,
    villageId: farmer.village_id,
    villageName: village?.name_en ?? null,
    villageCapacity: village?.daily_visitor_capacity ?? null,
    farmName: farmer.farm_name,
    verificationStatus: farmer.verification_status,
    maxVisitorsPerSession: farmer.max_visitors_per_session,
    isAcceptingBookings: farmer.is_accepting_bookings,
  };
}

export async function listFarmerExperiences(
  farmerId: string
): Promise<VillageExperience[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("village_experiences")
    .select("*")
    .eq("farmer_id", farmerId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapExperienceRow);
}

export async function createExperience(
  input: ExperienceInsert
): Promise<DataResult<VillageExperience>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("village_experiences")
    .insert(input)
    .select("*")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "The experience could not be saved.");
  }

  return success(mapExperienceRow(data));
}

export async function setExperienceActive(
  experienceId: string,
  isActive: boolean
): Promise<DataResult<VillageExperience>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("village_experiences")
    .update({ is_active: isActive })
    .eq("id", experienceId)
    .select("*")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "The experience could not be updated.");
  }

  return success(mapExperienceRow(data));
}

export async function listFarmerAccommodations(
  hostUserId: string
): Promise<Accommodation[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("accommodations")
    .select("*")
    .eq("host_id", hostUserId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapAccommodationRow);
}

export async function createAccommodation(
  input: AccommodationInsert
): Promise<DataResult<Accommodation>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("accommodations")
    .insert(input)
    .select("*")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "The stay could not be saved.");
  }

  return success(mapAccommodationRow(data));
}

/**
 * Only the custodian's own blocks are ever returned: the query is scoped to
 * entity_type 'farmer' and their own profile id.
 */
export async function listFarmerAvailability(
  farmerId: string,
  fromIso: string,
  toIso: string
): Promise<AvailabilityBlock[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("availability_blocks")
    .select("*")
    .eq("entity_type", "farmer")
    .eq("entity_id", farmerId)
    .gte("block_date", fromIso)
    .lte("block_date", toIso)
    .order("block_date", { ascending: true });

  if (error || !data) return [];
  return data.map(mapAvailabilityRow);
}

export async function setAvailabilityBlock(input: {
  farmerId: string;
  blockDate: string;
  isBlocked: boolean;
  reason: string | null;
  createdBy: string;
}): Promise<DataResult<AvailabilityBlock>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("availability_blocks")
    .upsert(
      {
        entity_type: "farmer" as const,
        entity_id: input.farmerId,
        block_date: input.blockDate,
        is_blocked: input.isBlocked,
        reason: input.reason,
        created_by: input.createdBy,
      },
      { onConflict: "entity_type,entity_id,block_date" }
    )
    .select("*")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "The date could not be updated.");
  }

  return success(mapAvailabilityRow(data));
}

export async function updateFarmerSettings(input: {
  farmerId: string;
  maxVisitorsPerSession: number | null;
  isAcceptingBookings: boolean;
}): Promise<DataResult<{ id: string }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("farmer_profiles")
    .update({
      max_visitors_per_session: input.maxVisitorsPerSession,
      is_accepting_bookings: input.isAcceptingBookings,
    })
    .eq("id", input.farmerId)
    .select("id")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "Your settings could not be saved.");
  }

  return success(data);
}

/**
 * Requests addressed to this custodian. listVisibleBookings() is already scoped
 * by RLS; the filter makes the domain boundary explicit.
 */
export async function listIncomingRequests(farmerId: string): Promise<Booking[]> {
  const bookings = await listVisibleBookings();
  return bookings.filter((booking) => booking.farmerId === farmerId);
}

export async function listFarmerBookings(farmerId: string): Promise<Booking[]> {
  return listIncomingRequests(farmerId);
}
