"use server";

import { revalidatePath } from "next/cache";
import { requirePortalRole } from "@/lib/rbac/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { issueItinerary } from "@/features/bookings/repository";
import {
  assignMitra,
  recordVerification,
  updateGrievance,
  type VerifiableKind,
} from "./repository";
import type { VerificationStatus } from "@/types/domain";

export interface AdminActionState {
  error?: string;
  successMessage?: string;
}

const ADMIN_ROLES = ["field_admin", "super_admin"] as const;
const VERIFIABLE: VerifiableKind[] = [
  "farmer",
  "host",
  "mitra",
  "experience",
  "accommodation",
  "food",
  "knowledge",
];
const DECISIONS: VerificationStatus[] = ["verified", "rejected", "suspended"];

/**
 * Records an administrator decision on any verifiable entity. The role check
 * here is the UI-level gate; the database guard is the enforcement, and a
 * non-administrator attempting the same update is refused there.
 */
export async function recordVerificationAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await requirePortalRole([...ADMIN_ROLES], "/admin/verifications");

  const kind = formData.get("kind")?.toString() as VerifiableKind | undefined;
  const id = formData.get("id")?.toString();
  const decision = formData.get("decision")?.toString() as VerificationStatus | undefined;

  if (!kind || !id || !decision || !VERIFIABLE.includes(kind) || !DECISIONS.includes(decision)) {
    return { error: "That verification request is not valid." };
  }

  const result = await recordVerification({
    kind,
    id,
    decision,
    adminUserId: ctx.userId,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath("/admin");
  revalidatePath("/admin/verifications");
  revalidatePath("/");

  return {
    successMessage:
      decision === "verified"
        ? "Verified. It can now appear in public listings."
        : decision === "rejected"
          ? "Rejected. It stays hidden from visitors."
          : "Suspended. It is no longer publicly visible.",
  };
}

export async function assignMitraAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await requirePortalRole([...ADMIN_ROLES], "/admin/bookings");

  const bookingId = formData.get("bookingId")?.toString();
  const mitraId = formData.get("mitraId")?.toString();
  const farmerId = formData.get("farmerId")?.toString() || null;
  const instructions = formData.get("instructions")?.toString() || null;

  if (!bookingId || !mitraId) {
    return { error: "Choose a booking and a Mitra." };
  }
  if (instructions && instructions.length > 500) {
    return { error: "Keep the instructions under 500 characters." };
  }

  const result = await assignMitra({
    bookingId,
    mitraId,
    farmerId,
    adminUserId: ctx.userId,
    instructions,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath("/admin/bookings");
  revalidatePath("/mitra");
  return { successMessage: "Mitra assigned. They will see the visit in their workspace." };
}

export async function updateGrievanceAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  await requirePortalRole([...ADMIN_ROLES], "/admin/grievances");

  const id = formData.get("id")?.toString();
  const status = formData.get("status")?.toString();
  const notes = formData.get("resolutionNotes")?.toString() || null;

  const allowed = ["open", "in_review", "escalated", "resolved", "closed"];
  if (!id || !status || !allowed.includes(status)) {
    return { error: "That grievance update is not valid." };
  }
  if (notes && notes.length > 1000) {
    return { error: "Keep the resolution note under 1000 characters." };
  }

  const result = await updateGrievance({ id, status, resolutionNotes: notes });
  if (!result.ok) return { error: result.error };

  revalidatePath("/admin/grievances");
  revalidatePath("/admin");
  return { successMessage: "Grievance updated." };
}

/**
 * Issues the verified itinerary for a booking. Administrator-only: the RLS
 * policy on booking_itinerary_items refuses any other writer.
 */
export async function issueItineraryAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  const ctx = await requirePortalRole([...ADMIN_ROLES], "/admin/bookings");

  const bookingId = formData.get("bookingId")?.toString();
  if (!bookingId) return { error: "Missing booking." };

  const slots = ["morning", "afternoon", "evening", "night"] as const;
  const items = slots
    .map((slot) => ({
      slot,
      title: (formData.get(slot)?.toString() ?? "").trim(),
      detail: null,
      isVerified: true,
    }))
    .filter((item) => item.title.length > 0);

  if (items.length === 0) {
    return { error: "Fill in at least one part of the day." };
  }

  if (items.some((item) => item.title.length > 200)) {
    return { error: "Keep each part of the day under 200 characters." };
  }

  const result = await issueItinerary({
    bookingId,
    adminUserId: ctx.userId,
    items,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath("/admin/bookings");
  revalidatePath("/bookings");
  revalidatePath("/mitra");
  return { successMessage: "Itinerary issued. The visitor and the Mitra now see it." };
}

/**
 * Configures a village's daily visitor capacity.
 *
 * The value is a field decision, never a default: the form starts empty and the
 * database refuses zero. The RPC writes an audit row in the same transaction, so
 * who changed what, and why, is recorded with the change.
 */
export async function configureVillageCapacityAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  await requirePortalRole([...ADMIN_ROLES], "/admin");

  const villageId = formData.get("villageId")?.toString();
  const rawCapacity = formData.get("capacity")?.toString().trim() ?? "";
  const reason = formData.get("reason")?.toString().trim() ?? "";

  if (!villageId) {
    return { error: "Missing village." };
  }

  const capacity = rawCapacity === "" ? null : Number(rawCapacity);

  if (capacity !== null && (!Number.isInteger(capacity) || capacity <= 0)) {
    return { error: "Enter a whole number of visitors greater than zero." };
  }

  if (reason.length < 5) {
    return { error: "Record why this capacity was approved (at least 5 characters)." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "The database is not configured, so capacity cannot be saved." };
  }

  const { error } = await supabase.rpc("configure_village_capacity", {
    p_village_id: villageId,
    p_capacity: capacity,
    p_reason: reason,
  });

  if (error) {
    return { error: readableAdminError(error.message) };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/impact");
  revalidatePath("/villages");

  return {
    successMessage:
      capacity === null
        ? "Capacity cleared. Bookings cannot be confirmed until it is set."
        : `Daily capacity set to ${capacity} visitors.`,
  };
}

/** Moves a village between verification states. Audited by the database. */
export async function setVillageVerificationAction(
  _prevState: AdminActionState,
  formData: FormData
): Promise<AdminActionState> {
  await requirePortalRole([...ADMIN_ROLES], "/admin");

  const villageId = formData.get("villageId")?.toString();
  const status = formData.get("status")?.toString() as VerificationStatus | undefined;
  const note = formData.get("note")?.toString().trim() ?? "";

  if (!villageId || !status) {
    return { error: "Missing village or status." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "The database is not configured, so verification cannot be saved." };
  }

  const { error } = await supabase.rpc("set_village_verification", {
    p_village_id: villageId,
    p_status: status,
    p_note: note === "" ? null : note,
  });

  if (error) {
    return { error: readableAdminError(error.message) };
  }

  revalidatePath("/admin");
  revalidatePath("/villages");

  return { successMessage: `Village marked ${status.replace(/_/g, " ")}.` };
}

/**
 * Turns a database refusal into a sentence an administrator can act on, without
 * repeating the rule here.
 */
function readableAdminError(message: string): string {
  if (message.includes("MANVASAM_FORBIDDEN")) {
    return "Only a field or super administrator can do this.";
  }
  if (message.includes("MANVASAM_CAPACITY_UNCONFIGURED")) {
    return "Set a daily visitor capacity before marking this village verified.";
  }
  if (message.includes("MANVASAM_CAPACITY_INVALID")) {
    return message.split("MANVASAM_CAPACITY_INVALID:").pop()?.trim() ?? "That value was refused.";
  }
  if (
    message.includes("Could not find the function") ||
    message.includes("schema cache") ||
    message.includes("does not exist")
  ) {
    return "This deployment is missing migration 202612150001_pilot_capacity_hardening. Apply it, then try again.";
  }
  if (message.includes("row-level security")) {
    return "You do not have permission to change this village.";
  }
  return "That change could not be saved.";
}
