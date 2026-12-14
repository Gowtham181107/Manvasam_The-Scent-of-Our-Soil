import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { freshAttemptKey, isDuplicateSubmission } from "@/lib/bookings/idempotency";
import { failure, success, type DataResult } from "@/lib/data/result";
import { buildBreakdown, stayNights } from "@/lib/bookings/capacity";
import type { Database } from "@/types/database";
import type { Booking, BookingStatus, CapacitySnapshot } from "@/types/domain";
import type { SupportedLocale } from "@/types/i18n";

type BookingRow = Database["public"]["Tables"]["bookings"]["Row"];
type BookingInsert = Database["public"]["Tables"]["bookings"]["Insert"];
type BookingUpdate = Database["public"]["Tables"]["bookings"]["Update"];

export type BookingErrorCode =
  | "not_configured"
  | "capacity_exceeded"
  | "capacity_blocked"
  | "capacity_invalid"
  | "capacity_unconfigured"
  | "host_required"
  | "transition_invalid"
  | "decision_unauthorised"
  | "not_permitted"
  | "not_found"
  | "unknown";

const ERROR_CODES: Record<string, BookingErrorCode> = {
  MANVASAM_CAPACITY_EXCEEDED: "capacity_exceeded",
  MANVASAM_CAPACITY_BLOCKED: "capacity_blocked",
  MANVASAM_CAPACITY_INVALID: "capacity_invalid",
  MANVASAM_BOOKING_TRANSITION_INVALID: "transition_invalid",
  MANVASAM_BOOKING_DECISION_UNAUTHORISED: "decision_unauthorised",
  MANVASAM_CAPACITY_UNCONFIGURED: "capacity_unconfigured",
  MANVASAM_HOST_REQUIRED: "host_required",
};

/**
 * Translates a database refusal into something the UI can act on. The database
 * raises typed messages (MANVASAM_*) from its guards; nothing here re-implements
 * the rule, it only explains it.
 */
export function classifyBookingError(message?: string): {
  code: BookingErrorCode;
  message: string;
} {
  if (!message) {
    return { code: "unknown", message: "The request could not be completed." };
  }

  for (const [prefix, code] of Object.entries(ERROR_CODES)) {
    if (message.includes(prefix)) {
      const detail = message.split(`${prefix}:`)[1]?.trim();
      return { code, message: detail ?? message };
    }
  }

  // A deployment that has not had the capacity-hardening migration applied
  // reports a missing column or function. That is an operational fact, not
  // something to show a visitor.
  if (
    message.includes("idempotency_key") ||
    message.includes("Could not find the function") ||
    message.includes("schema cache")
  ) {
    return {
      code: "not_configured",
      message: "Booking is not available on this deployment yet. Please try later.",
    };
  }

  if (message.includes("row-level security")) {
    return {
      code: "not_permitted",
      message: "You do not have permission to change this booking.",
    };
  }

  return { code: "unknown", message };
}

export function mapBookingRow(row: BookingRow): Booking {
  return {
    id: row.id,
    bookingReference: row.booking_reference,
    touristUserId: row.tourist_user_id,
    villageId: row.village_id,
    farmerId: row.farmer_id,
    accommodationId: row.accommodation_id,
    microCircuitId: row.micro_circuit_id,
    arrivalDate: row.arrival_date,
    departureDate: row.departure_date,
    visitorCount: row.visitor_count,
    preferredLanguage: row.preferred_language,
    languageAssistanceRequired: row.language_assistance_required,
    dietaryNotes: row.dietary_notes,
    specialRequests: row.special_requests,
    status: row.status,
    quotationStatus: row.quotation_status,
    totalAmountInr: Number(row.total_amount_inr),
    farmerAllocationInr: Number(row.farmer_allocation_inr),
    accommodationAllocationInr: Number(row.accommodation_allocation_inr),
    mitraAllocationInr: Number(row.mitra_allocation_inr),
    transportAllocationInr: Number(row.transport_allocation_inr),
    mealAllocationInr: Number(row.meal_allocation_inr),
    platformFeeInr: Number(row.platform_fee_inr),
    hostDecision: row.host_decision,
    hostDecidedAt: row.host_decided_at,
    hostDecisionByUserId: row.host_decision_by_user_id,
    hostDecisionMode: row.host_decision_mode,
    hostConfirmationChannel: row.host_confirmation_channel,
    hostDecisionNote: row.host_decision_note,
    holdExpiresAt: row.hold_expires_at,
    completedAt: row.completed_at ?? null,
    completionConfirmedAt: row.completion_confirmed_at ?? null,
    disputeOpenedAt: row.dispute_opened_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function generateBookingReference(now = new Date()): string {
  const stamp = now.toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MV-${stamp}-${random}`;
}

export interface BookingSelections {
  experiences: { experienceId: string; participantCount: number }[];
  food: { foodOfferingId: string; mealCount: number }[];
}

export interface CreateBookingInput {
  villageId: string;
  farmerId: string | null;
  accommodationId: string | null;
  microCircuitId: string | null;
  arrivalDate: string;
  departureDate: string;
  visitorCount: number;
  preferredLanguage: SupportedLocale;
  languageAssistanceRequired: boolean;
  dietaryNotes: string | null;
  specialRequests: string | null;
  /** One key per submission attempt; makes a retried submit idempotent. */
  idempotencyKey?: string | null;
  selections?: BookingSelections;
}

/**
 * Creates a booking request. The insert guard derives the tourist from the
 * session, forces server-computed fields to zero, reserves capacity and moves
 * the request to awaiting_host_response — so this function never sends a price,
 * a status or a tourist id of its own.
 */
export async function createBookingRequest(
  input: CreateBookingInput
): Promise<DataResult<Booking>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure(
      "Supabase is not configured, so a booking cannot be recorded.",
      "not_configured"
    );
  }

  const payload: BookingInsert = {
    booking_reference: generateBookingReference(),
    // Overwritten by the guard with auth.uid(); present only to satisfy NOT NULL.
    tourist_user_id: "00000000-0000-0000-0000-000000000000",
    village_id: input.villageId,
    farmer_id: input.farmerId,
    accommodation_id: input.accommodationId,
    micro_circuit_id: input.microCircuitId,
    arrival_date: input.arrivalDate,
    departure_date: input.departureDate,
    visitor_count: input.visitorCount,
    preferred_language: input.preferredLanguage,
    language_assistance_required: input.languageAssistanceRequired,
    dietary_notes: input.dietaryNotes,
    special_requests: input.specialRequests,
    idempotency_key: input.idempotencyKey ?? null,
  };

  const { data, error } = await supabase
    .from("bookings")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    // A retried submit reuses its key; the unique index refuses the duplicate and
    // we return the request that already exists rather than a second one.
    const submissionKey = input.idempotencyKey ?? null;

    if (isDuplicateSubmission(error, submissionKey) && submissionKey) {
      const { data: existing } = await supabase
        .from("bookings")
        .select("*")
        .eq("idempotency_key", submissionKey)
        .maybeSingle();

      if (existing && existing.status !== "cancelled") {
        return success(mapBookingRow(existing));
      }

      // The key belonged to a cancelled attempt. This is a new request, not a
      // retry, so it gets a fresh key and is created properly.
      if (existing) {
        return createBookingRequest({
          ...input,
          idempotencyKey: freshAttemptKey(submissionKey),
        });
      }
    }

    const classified = classifyBookingError(error?.message);
    return failure(classified.message, classified.code);
  }

  const booking = mapBookingRow(data);

  // Line items are written after the booking so the insert guard has already
  // fixed the tourist and the status. A failure here is reported, never hidden:
  // the request exists, but the visitor must know what is missing from it.
  if (input.selections) {
    const attached = await attachSelections(booking.id, input.selections);
    if (!attached.ok) {
      return failure(
        `Request ${booking.bookingReference} was created, but its selections could not be saved: ${attached.error}`,
        "selection_failed"
      );
    }
  }

  return success(booking);
}

async function attachSelections(
  bookingId: string,
  selections: BookingSelections
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: "Supabase is not configured." };
  }

  if (selections.experiences.length > 0) {
    const { error } = await supabase.from("booking_experiences").insert(
      selections.experiences.map((item) => ({
        booking_id: bookingId,
        experience_id: item.experienceId,
        participant_count: item.participantCount,
        unit_price_inr: 0,
        line_total_inr: 0,
      }))
    );

    if (error) return { ok: false, error: error.message };
  }

  if (selections.food.length > 0) {
    const { error } = await supabase.from("booking_food_selections").insert(
      selections.food.map((item) => ({
        booking_id: bookingId,
        food_offering_id: item.foodOfferingId,
        meal_count: item.mealCount,
        unit_price_inr: 0,
      }))
    );

    if (error) return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function getBookingByReference(
  reference: string
): Promise<Booking | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("booking_reference", reference)
    .maybeSingle();

  if (error || !data) return null;
  return mapBookingRow(data);
}

/**
 * Row Level Security decides the scope: a tourist sees their own requests, a
 * farmer the requests addressed to them, a Mitra only assigned bookings, and an
 * administrator everything.
 */
export async function listVisibleBookings(): Promise<Booking[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapBookingRow);
}

export interface HostDecisionInput {
  bookingReference: string;
  decision: "accepted" | "rejected";
  note: string | null;
  decidedByUserId: string;
  mode: "direct_farmer" | "mitra_assisted";
}

/**
 * Records the host's decision. The status is derived here, but the database
 * decides whether this actor may take it (guard_booking_status_transitions).
 */
export async function recordHostDecision(
  input: HostDecisionInput
): Promise<DataResult<Booking>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const patch: BookingUpdate = {
    status: input.decision === "accepted" ? "confirmed" : "cancelled",
    host_decision: input.decision,
    host_decided_at: new Date().toISOString(),
    host_decision_by_user_id: input.decidedByUserId,
    host_decision_mode: input.mode,
    host_decision_note: input.note,
    ...(input.decision === "rejected"
      ? { cancellation_reason: input.note ?? "Rejected by host" }
      : {}),
  };

  const { data, error } = await supabase
    .from("bookings")
    .update(patch)
    .eq("booking_reference", input.bookingReference)
    .select("*")
    .maybeSingle();

  if (error) {
    const classified = classifyBookingError(error.message);
    return failure(classified.message, classified.code);
  }

  if (!data) {
    return failure(
      "That booking request was not found, or it is not yours to decide.",
      "not_found"
    );
  }

  return success(mapBookingRow(data));
}

export async function cancelBookingRequest(
  bookingReference: string,
  reason: string
): Promise<DataResult<Booking>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("bookings")
    .update({
      status: "cancelled" as BookingStatus,
      cancellation_reason: reason,
      cancelled_at: new Date().toISOString(),
    })
    .eq("booking_reference", bookingReference)
    .select("*")
    .maybeSingle();

  if (error) {
    const classified = classifyBookingError(error.message);
    return failure(classified.message, classified.code);
  }

  if (!data) {
    return failure("That booking request was not found.", "not_found");
  }

  return success(mapBookingRow(data));
}

export interface BookingFinancials {
  lines: { key: string; label: string; amountInr: number }[];
  totalInr: number;
  balanced: boolean;
}

const LINE_LABELS: Record<string, string> = {
  farmerAllocationInr: "Host / knowledge custodian",
  accommodationAllocationInr: "Stay",
  mitraAllocationInr: "Mitra assistance",
  transportAllocationInr: "Local transport",
  mealAllocationInr: "Meals",
  platformFeeInr: "MANVASAM platform fee",
};

/** Reads the stored split and verifies it still adds up to the stored total. */
export function getBookingFinancials(booking: Booking): BookingFinancials {
  const breakdown = buildBreakdown(booking);

  return {
    lines: breakdown.lines.map((line) => ({
      key: line.key,
      label: LINE_LABELS[line.key] ?? line.key,
      amountInr: line.amountInr,
    })),
    totalInr: booking.totalAmountInr,
    balanced: breakdown.balanced,
  };
}

/** Nightly seats left for a village, aggregated — no individual holds leak. */
export async function getCapacitySnapshot(
  villageId: string,
  arrivalDate: string,
  departureDate: string,
  farmerId?: string | null
): Promise<CapacitySnapshot[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase.rpc("village_capacity_snapshot", {
    p_village_id: villageId,
    p_from: arrivalDate,
    p_to: departureDate,
    p_farmer_id: farmerId ?? null,
  });

  if (error || !data) return [];

  return data.map((row) => ({
    holdDate: row.hold_date,
    capacity: row.capacity,
    held: row.held,
    remaining: row.remaining,
    isBlocked: row.is_blocked,
  }));
}

export { stayNights };

export interface BookingDetailLine {
  titleEn: string;
  participantCount: number;
}

export interface BookingDetail {
  booking: Booking;
  experiences: BookingDetailLine[];
  food: { name: string; mealCount: number }[];
  mitraAssigned: boolean;
  assignmentStatus: string | null;
}

/**
 * One booking with its line items. Row Level Security decides whether this
 * caller may see it at all; a booking that is not theirs returns null.
 */
export async function getBookingDetail(
  reference: string
): Promise<BookingDetail | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const booking = await getBookingByReference(reference);
  if (!booking) return null;

  const [experienceRows, foodRows, assignmentRows] = await Promise.all([
    supabase
      .from("booking_experiences")
      .select("experience_id, participant_count")
      .eq("booking_id", booking.id),
    supabase
      .from("booking_food_selections")
      .select("food_offering_id, meal_count")
      .eq("booking_id", booking.id),
    supabase
      .from("booking_assignments")
      .select("status, assignment_type")
      .eq("booking_id", booking.id),
  ]);

  const experienceIds = (experienceRows.data ?? []).map((row) => row.experience_id);
  const foodIds = (foodRows.data ?? []).map((row) => row.food_offering_id);

  const [experienceTitles, foodNames] = await Promise.all([
    experienceIds.length > 0
      ? supabase.from("village_experiences").select("id, title_en").in("id", experienceIds)
      : Promise.resolve({ data: [] as { id: string; title_en: string }[] }),
    foodIds.length > 0
      ? supabase.from("food_offerings").select("id, name").in("id", foodIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);

  const titleById = new Map(
    (experienceTitles.data ?? []).map((row) => [row.id, row.title_en])
  );
  const nameById = new Map((foodNames.data ?? []).map((row) => [row.id, row.name]));

  const assignments = assignmentRows.data ?? [];

  return {
    booking,
    experiences: (experienceRows.data ?? []).map((row) => ({
      titleEn: titleById.get(row.experience_id) ?? "Experience",
      participantCount: row.participant_count,
    })),
    food: (foodRows.data ?? []).map((row) => ({
      name: nameById.get(row.food_offering_id) ?? "Meal",
      mealCount: row.meal_count,
    })),
    mitraAssigned: assignments.length > 0,
    assignmentStatus: assignments[0]?.status ?? null,
  };
}

export interface ItineraryItem {
  slot: "morning" | "afternoon" | "evening" | "night";
  title: string;
  detail: string | null;
  isVerified: boolean;
}

/** The itinerary an administrator has actually issued for this booking. */
export async function getIssuedItinerary(
  bookingId: string
): Promise<ItineraryItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("booking_itinerary_items")
    .select("slot, title, detail, is_verified")
    .eq("booking_id", bookingId);

  if (error || !data) return [];

  const order: ItineraryItem["slot"][] = ["morning", "afternoon", "evening", "night"];
  return data
    .map((row) => ({
      slot: row.slot,
      title: row.title,
      detail: row.detail,
      isVerified: row.is_verified,
    }))
    .sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
}

/**
 * Replaces the issued itinerary for a booking. Administrator-only in the
 * database: the RLS policy refuses anyone else, so this cannot be reached from
 * a farmer, Mitra or tourist session even if the action were called directly.
 */
export async function issueItinerary(input: {
  bookingId: string;
  adminUserId: string;
  items: ItineraryItem[];
}): Promise<DataResult<ItineraryItem[]>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return failure("Supabase is not configured.", "not_configured");

  const { error: clearError } = await supabase
    .from("booking_itinerary_items")
    .delete()
    .eq("booking_id", input.bookingId);

  if (clearError) {
    return failure(clearError.message, "itinerary_failed");
  }

  const { error } = await supabase.from("booking_itinerary_items").insert(
    input.items.map((item) => ({
      booking_id: input.bookingId,
      slot: item.slot,
      title: item.title,
      detail: item.detail,
      is_verified: true,
      issued_by: input.adminUserId,
    }))
  );

  if (error) {
    return failure(
      error.message.includes("row-level security")
        ? "Only an administrator can issue an itinerary."
        : error.message,
      "itinerary_failed"
    );
  }

  return success(await getIssuedItinerary(input.bookingId));
}
