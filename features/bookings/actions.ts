"use server";

import { formText } from "@/lib/forms/form-data";
import { getVillageBookingOptions } from "@/features/tourist/repository";
import { quoteBookingOnAcceptance } from "@/features/payments/service";
import { formatMinorUnits } from "@/lib/payments/money";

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
    villageId: formText(formData, "villageId"),
    farmerId: formText(formData, "farmerId"),
    accommodationId: formText(formData, "accommodationId"),
    microCircuitId: formText(formData, "microCircuitId"),
    arrivalDate: formText(formData, "arrivalDate"),
    departureDate: formText(formData, "departureDate"),
    visitorCount: formText(formData, "visitorCount"),
    preferredLanguage: formText(formData, "preferredLanguage") ?? "en",
    languageAssistanceRequired: formText(formData, "languageAssistanceRequired"),
    dietaryNotes: formText(formData, "dietaryNotes"),
    specialRequests: formText(formData, "specialRequests"),
    idempotencyKey: formText(formData, "idempotencyKey"),
  });

  if (!parsed.success) {
    // Log the field names and codes (never the values — they can be personal) so a
    // validation failure identifies itself instead of reading as "check the
    // details", and return each message against its field.
    console.error(
      "[bookings] validation failed:",
      parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "(form)",
        message: issue.message,
        code: issue.code,
      }))
    );

    return {
      error: parsed.error.issues
        .map((issue) => `${issue.path.join(".") || "Form"}: ${issue.message}`)
        .join(" · "),
    };
  }

  // A village with no host would store a request nobody can answer: the host's
  // queue filters on their own id, so the visitor would be told a host had been
  // asked while no host ever saw it. The database refuses this too; this check
  // exists so the visitor gets a sentence instead of a constraint error.
  if (!parsed.data.farmerId) {
    const options = await getVillageBookingOptions(parsed.data.villageId);
    if (options.custodians.length === 0) {
      return {
        error:
          "No host in this village is accepting requests yet, so nothing was sent. Please try another village or come back later.",
      };
    }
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
    bookingReference: formText(formData, "bookingReference"),
    decision: formText(formData, "decision"),
    note: formText(formData, "note"),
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

  // Accepting prices the request from the published rate card, so the visitor sees
  // an amount immediately instead of waiting for the host to type figures.
  let quoted: { ok: true; totalMinor: number; hostPayoutMinor: number } | null = null;
  let quoteProblem: string | null = null;

  if (parsed.data.decision === "accepted") {
    const outcome = await quoteBookingOnAcceptance({
      bookingId: result.data.id,
      actorUserId: ctx.userId,
    });

    if (outcome.ok) {
      quoted = outcome;
    } else if (outcome.reason === "rate_card_missing") {
      quoteProblem =
        "This deployment has no rate card yet, so the visitor cannot be asked to pay. Apply migration 202612160005_platform_rate_card.";
    } else if (outcome.reason === "nothing_to_price") {
      quoteProblem =
        "This request has nothing to price yet, so the visitor cannot pay until an experience or a stay is added.";
    }
  }

  revalidatePath("/farmer");
  revalidatePath("/farmer/requests");
  revalidatePath("/bookings");
  return {
    successMessage:
      parsed.data.decision === "accepted"
        ? quoted
          ? `Request ${parsed.data.bookingReference} accepted and priced at ${formatMinorUnits(quoted.totalMinor)}. Your share is ${formatMinorUnits(quoted.hostPayoutMinor)}.`
          : `Request ${parsed.data.bookingReference} accepted, but not priced. ${quoteProblem ?? ""}`
        : `Request ${parsed.data.bookingReference} declined and released.`,
  };
}

export async function cancelBookingAction(
  _prevState: BookingActionState,
  formData: FormData
): Promise<BookingActionState> {
  await requirePortalRole([...TOURIST_ROLES], "/bookings");

  const parsed = cancelBookingSchema.safeParse({
    bookingReference: formText(formData, "bookingReference"),
    reason: formText(formData, "reason"),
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
