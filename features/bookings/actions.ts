"use server";

import { revalidatePath } from "next/cache";
import { requirePortalRole } from "@/lib/rbac/guards";
import {
  cancelBookingRequest,
  createBookingRequest,
  getCapacitySnapshot,
  recordHostDecision,
} from "./repository";
import { bookingRequestSchema, cancelBookingSchema, hostDecisionSchema } from "./schemas";

export interface BookingActionState {
  error?: string;
  successMessage?: string;
  bookingReference?: string;
}

const TOURIST_ROLES = ["tourist", "farmer", "host", "field_admin", "super_admin"] as const;
const HOST_ROLES = ["farmer", "host", "field_admin", "super_admin"] as const;

/**
 * Pre-flight capacity check for the booking form. The database still decides at
 * insert time; this only lets the UI say "full on 12 Feb" before the request is
 * sent.
 */
export async function checkAvailabilityAction(
  villageId: string,
  arrivalDate: string,
  departureDate: string,
  farmerId?: string | null
) {
  await requirePortalRole([...TOURIST_ROLES], "/");
  return getCapacitySnapshot(villageId, arrivalDate, departureDate, farmerId ?? null);
}

export async function createBookingRequestAction(
  _prevState: BookingActionState,
  formData: FormData
): Promise<BookingActionState> {
  await requirePortalRole([...TOURIST_ROLES], "/");

  const parsed = bookingRequestSchema.safeParse({
    villageId: formData.get("villageId"),
    farmerId: formData.get("farmerId"),
    accommodationId: formData.get("accommodationId"),
    microCircuitId: formData.get("microCircuitId"),
    arrivalDate: formData.get("arrivalDate"),
    departureDate: formData.get("departureDate"),
    visitorCount: formData.get("visitorCount"),
    preferredLanguage: formData.get("preferredLanguage") ?? "en",
    languageAssistanceRequired: formData.get("languageAssistanceRequired") ?? undefined,
    dietaryNotes: formData.get("dietaryNotes"),
    specialRequests: formData.get("specialRequests"),
    idempotencyKey: formData.get("idempotencyKey"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the booking details." };
  }

  // Selected line items arrive as repeated form fields. The visitor count is
  // used as the participant count for each experience, and one meal per
  // selection; both are recorded, never priced.
  const experienceIds = formData.getAll("experienceIds").map(String).filter(Boolean);
  const foodIds = formData.getAll("foodIds").map(String).filter(Boolean);

  const result = await createBookingRequest({
    villageId: parsed.data.villageId,
    farmerId: parsed.data.farmerId || null,
    accommodationId: parsed.data.accommodationId || null,
    microCircuitId: parsed.data.microCircuitId || null,
    arrivalDate: parsed.data.arrivalDate,
    departureDate: parsed.data.departureDate,
    visitorCount: parsed.data.visitorCount,
    preferredLanguage: parsed.data.preferredLanguage,
    languageAssistanceRequired: parsed.data.languageAssistanceRequired === "on",
    dietaryNotes: parsed.data.dietaryNotes || null,
    specialRequests: parsed.data.specialRequests || null,
    idempotencyKey: parsed.data.idempotencyKey || null,
    selections: {
      experiences: experienceIds.map((experienceId) => ({
        experienceId,
        participantCount: parsed.data.visitorCount,
      })),
      food: foodIds.map((foodOfferingId) => ({ foodOfferingId, mealCount: 1 })),
    },
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/bookings");
  revalidatePath("/farmer");
  return {
    successMessage: `Request ${result.data.bookingReference} sent to the host.`,
    bookingReference: result.data.bookingReference,
  };
}

export async function hostDecisionAction(
  _prevState: BookingActionState,
  formData: FormData
): Promise<BookingActionState> {
  const ctx = await requirePortalRole([...HOST_ROLES], "/farmer");

  const parsed = hostDecisionSchema.safeParse({
    bookingReference: formData.get("bookingReference"),
    decision: formData.get("decision"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the decision details." };
  }

  const result = await recordHostDecision({
    bookingReference: parsed.data.bookingReference,
    decision: parsed.data.decision,
    note: parsed.data.note || null,
    decidedByUserId: ctx.userId,
    mode: "direct_farmer",
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer");
  revalidatePath("/farmer/requests");
  revalidatePath("/bookings");
  return {
    successMessage:
      parsed.data.decision === "accepted"
        ? `Request ${parsed.data.bookingReference} accepted.`
        : `Request ${parsed.data.bookingReference} declined and released.`,
  };
}

export async function cancelBookingAction(
  _prevState: BookingActionState,
  formData: FormData
): Promise<BookingActionState> {
  await requirePortalRole([...TOURIST_ROLES], "/bookings");

  const parsed = cancelBookingSchema.safeParse({
    bookingReference: formData.get("bookingReference"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the cancellation details." };
  }

  const result = await cancelBookingRequest(
    parsed.data.bookingReference,
    parsed.data.reason
  );

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/bookings");
  revalidatePath("/farmer");
  return { successMessage: `Request ${parsed.data.bookingReference} cancelled.` };
}
