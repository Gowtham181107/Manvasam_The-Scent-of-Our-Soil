import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { failure, success, type DataResult } from "@/lib/data/result";
import { mapBookingRow } from "@/features/bookings/repository";
import type { Database } from "@/types/database";
import type { AssignmentStatus, Booking } from "@/types/domain";

type AssignmentRow = Database["public"]["Tables"]["booking_assignments"]["Row"];

export interface MitraWorkspace {
  mitraProfileId: string | null;
  villageId: string | null;
  villageName: string | null;
  languagesSpoken: string[];
  transportCapable: boolean;
  firstAidTrained: boolean;
  availabilityStatus: string | null;
  isActiveMitra: boolean;
  verificationStatus: string | null;
}

export interface MitraAssignment {
  id: string;
  bookingId: string;
  bookingReference: string;
  status: AssignmentStatus;
  assignmentType: string;
  meetingPoint: string | null;
  transportNotes: string | null;
  instructions: string | null;
  acceptedAt: string | null;
  completedAt: string | null;
  arrivalDate: string | null;
  departureDate: string | null;
  visitorCount: number | null;
  preferredLanguage: string | null;
  languageAssistanceRequired: boolean;
  villageName: string | null;
  /** What the platform quoted for this Mitra's assistance, from the booking. */
  assistanceFeeInr: number;
}

export async function getMitraWorkspace(userId: string): Promise<MitraWorkspace> {
  const empty: MitraWorkspace = {
    mitraProfileId: null,
    villageId: null,
    villageName: null,
    languagesSpoken: [],
    transportCapable: false,
    firstAidTrained: false,
    availabilityStatus: null,
    isActiveMitra: false,
    verificationStatus: null,
  };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return empty;

  const { data } = await supabase
    .from("mitra_profiles")
    .select(
      "id, primary_village_id, languages_spoken, transport_coordination_capable, emergency_first_aid_trained, availability_status, is_active_mitra, verification_status"
    )
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  if (!data) return empty;

  const { data: village } = await supabase
    .from("villages")
    .select("name_en")
    .eq("id", data.primary_village_id)
    .maybeSingle();

  return {
    mitraProfileId: data.id,
    villageId: data.primary_village_id,
    villageName: village?.name_en ?? null,
    languagesSpoken: data.languages_spoken,
    transportCapable: data.transport_coordination_capable,
    firstAidTrained: data.emergency_first_aid_trained,
    availabilityStatus: data.availability_status,
    isActiveMitra: data.is_active_mitra,
    verificationStatus: data.verification_status,
  };
}

function mapAssignmentRow(
  row: AssignmentRow,
  booking: Booking | undefined,
  villageName: string | null
): MitraAssignment {
  return {
    id: row.id,
    bookingId: row.booking_id,
    bookingReference: booking?.bookingReference ?? "—",
    status: row.status,
    assignmentType: row.assignment_type,
    meetingPoint: row.meeting_point,
    transportNotes: row.transport_notes,
    instructions: row.instructions,
    acceptedAt: row.accepted_at,
    completedAt: row.completed_at,
    arrivalDate: booking?.arrivalDate ?? null,
    departureDate: booking?.departureDate ?? null,
    visitorCount: booking?.visitorCount ?? null,
    preferredLanguage: booking?.preferredLanguage ?? null,
    languageAssistanceRequired: booking?.languageAssistanceRequired ?? false,
    villageName,
    assistanceFeeInr: booking?.mitraAllocationInr ?? 0,
  };
}

/**
 * Every assignment addressed to this Mitra.
 *
 * Row Level Security already limits booking_assignments to the Mitra's own rows
 * and bookings to assigned bookings, so a Mitra can never enumerate unrelated
 * work. The explicit mitra_id filter documents the intent.
 */
export async function listMitraAssignments(
  mitraProfileId: string
): Promise<MitraAssignment[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: assignments, error } = await supabase
    .from("booking_assignments")
    .select("*")
    .eq("mitra_id", mitraProfileId)
    .order("created_at", { ascending: false });

  if (error || !assignments || assignments.length === 0) return [];

  const bookingIds = assignments.map((row) => row.booking_id);

  const [{ data: bookings }, { data: villages }] = await Promise.all([
    supabase.from("bookings").select("*").in("id", bookingIds),
    supabase.from("villages").select("id, name_en"),
  ]);

  const bookingById = new Map(
    (bookings ?? []).map((row) => [row.id, mapBookingRow(row)])
  );
  const villageNameById = new Map(
    (villages ?? []).map((row) => [row.id, row.name_en])
  );

  return assignments.map((row) => {
    const booking = bookingById.get(row.booking_id);
    const villageName = booking
      ? villageNameById.get(booking.villageId) ?? null
      : null;
    return mapAssignmentRow(row, booking, villageName);
  });
}

export async function getMitraAssignment(
  mitraProfileId: string,
  bookingReference: string
): Promise<MitraAssignment | null> {
  const assignments = await listMitraAssignments(mitraProfileId);
  return (
    assignments.find((item) => item.bookingReference === bookingReference) ?? null
  );
}

export interface AssignmentPatch {
  status?: AssignmentStatus;
  meetingPoint?: string | null;
  transportNotes?: string | null;
}

/**
 * The Mitra updates their own assignment. Identity fields are immutable in the
 * database guard, and the RLS policy refuses rows that are not theirs.
 */
export async function updateMitraAssignment(
  assignmentId: string,
  patch: AssignmentPatch
): Promise<DataResult<MitraAssignment>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const update: Database["public"]["Tables"]["booking_assignments"]["Update"] = {
    ...patch,
  };

  if (patch.status === "accepted") {
    update.accepted_at = new Date().toISOString();
  }
  if (patch.status === "completed") {
    update.completed_at = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from("booking_assignments")
    .update(update)
    .eq("id", assignmentId)
    .select("*")
    .maybeSingle();

  if (error) {
    return failure(
      error.message.includes("row-level security")
        ? "That assignment is not yours."
        : error.message,
      "update_failed"
    );
  }

  if (!data) {
    return failure(
      "That assignment was not found, or it is not yours to update.",
      "not_found"
    );
  }

  const booking = await supabase
    .from("bookings")
    .select("*")
    .eq("id", data.booking_id)
    .maybeSingle();

  const village = booking.data
    ? await supabase
        .from("villages")
        .select("name_en")
        .eq("id", booking.data.village_id)
        .maybeSingle()
    : { data: null };

  return success(
    mapAssignmentRow(
      data,
      booking.data ? mapBookingRow(booking.data) : undefined,
      village.data?.name_en ?? null
    )
  );
}

/** Counts for the Mitra dashboard, derived from the same scoped list. */
export function summariseAssignments(assignments: readonly MitraAssignment[]) {
  return {
    pending: assignments.filter((item) => item.status === "pending").length,
    active: assignments.filter(
      (item) => item.status === "accepted" || item.status === "in_progress"
    ).length,
    completed: assignments.filter((item) => item.status === "completed").length,
  };
}
