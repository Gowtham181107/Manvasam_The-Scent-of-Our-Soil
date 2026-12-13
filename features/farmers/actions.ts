"use server";

import { formText } from "@/lib/forms/form-data";

import { revalidatePath } from "next/cache";
import { requirePortalRole } from "@/lib/rbac/guards";
import {
  createAccommodation,
  createExperience,
  getFarmerWorkspace,
  setAvailabilityBlock,
  setExperienceActive,
  updateFarmerSettings,
} from "./repository";
import {
  accommodationSchema,
  availabilityBlockSchema,
  experienceSchema,
  farmerSettingsSchema,
  slugify,
} from "./schemas";

export interface FarmerActionState {
  error?: string;
  successMessage?: string;
}

const CUSTODIAN_ROLES = ["farmer", "host", "field_admin", "super_admin"] as const;

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}

/**
 * Submits an experience for verification. Prices are deliberately not accepted
 * from this form: they are set and verified by the field officer, so nothing
 * unverified can appear as a priced listing.
 */
export async function submitExperienceAction(
  _prevState: FarmerActionState,
  formData: FormData
): Promise<FarmerActionState> {
  const ctx = await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = experienceSchema.safeParse({
    titleEn: formText(formData, "titleEn"),
    category: formText(formData, "category"),
    durationHours: formText(formData, "durationHours"),
    maxParticipants: formText(formData, "maxParticipants"),
    descriptionEn: formText(formData, "descriptionEn"),
    photographyAllowed: formText(formData, "photographyAllowed"),
    requiresMitraTranslation: formText(formData, "requiresMitraTranslation"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the experience details." };
  }

  const workspace = await getFarmerWorkspace(ctx.userId);
  if (!workspace.farmerProfileId || !workspace.villageId) {
    return {
      error: "Your farmer profile is not set up yet, so an experience cannot be attached to you.",
    };
  }

  const result = await createExperience({
    village_id: workspace.villageId,
    farmer_id: workspace.farmerProfileId,
    slug: `${slugify(parsed.data.titleEn)}-${randomSuffix()}`,
    title_en: parsed.data.titleEn,
    category: parsed.data.category,
    description_en: parsed.data.descriptionEn,
    duration_hours: parsed.data.durationHours,
    max_participants: parsed.data.maxParticipants,
    photography_allowed: parsed.data.photographyAllowed === "on",
    requires_mitra_translation: parsed.data.requiresMitraTranslation === "on",
    price_per_person_inr: null,
    is_price_verified: false,
    verification_status: "pending_verification",
    is_active: true,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer/experiences");
  revalidatePath("/farmer");
  return {
    successMessage:
      "Experience submitted. It stays unverified until a field officer confirms it with you.",
  };
}

export async function toggleExperienceAction(
  _prevState: FarmerActionState,
  formData: FormData
): Promise<FarmerActionState> {
  await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const experienceId = formData.get("experienceId")?.toString();
  const nextActive = formData.get("nextActive")?.toString() === "true";

  if (!experienceId) {
    return { error: "Missing experience." };
  }

  const result = await setExperienceActive(experienceId, nextActive);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer/experiences");
  return {
    successMessage: nextActive
      ? "Experience is live again."
      : "Experience paused. It no longer appears as available.",
  };
}

export async function submitAccommodationAction(
  _prevState: FarmerActionState,
  formData: FormData
): Promise<FarmerActionState> {
  const ctx = await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = accommodationSchema.safeParse({
    name: formText(formData, "name"),
    accommodationType: formText(formData, "accommodationType"),
    description: formText(formData, "description"),
    maxGuests: formText(formData, "maxGuests"),
    amenities: formText(formData, "amenities"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the stay details." };
  }

  const workspace = await getFarmerWorkspace(ctx.userId);
  if (!workspace.villageId) {
    return { error: "Your profile is not linked to a village yet." };
  }

  const amenities = parsed.data.amenities
    ? parsed.data.amenities.split(",").map((item) => item.trim()).filter(Boolean)
    : [];

  const result = await createAccommodation({
    village_id: workspace.villageId,
    host_id: ctx.userId,
    slug: `${slugify(parsed.data.name)}-${randomSuffix()}`,
    name: parsed.data.name,
    accommodation_type: parsed.data.accommodationType,
    description: parsed.data.description,
    max_guests: parsed.data.maxGuests,
    amenities,
    nightly_rate_inr: null,
    is_price_verified: false,
    verification_status: "pending_verification",
    is_active: true,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer/experiences");
  revalidatePath("/farmer");
  return {
    successMessage:
      "Stay submitted for verification. It is not shown to tourists until a field officer inspects it.",
  };
}

export async function updateFarmerSettingsAction(
  _prevState: FarmerActionState,
  formData: FormData
): Promise<FarmerActionState> {
  const ctx = await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = farmerSettingsSchema.safeParse({
    maxVisitorsPerSession: formText(formData, "maxVisitorsPerSession"),
    isAcceptingBookings: formText(formData, "isAcceptingBookings"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the capacity settings." };
  }

  const workspace = await getFarmerWorkspace(ctx.userId);
  if (!workspace.farmerProfileId) {
    return { error: "Your farmer profile is not set up yet." };
  }

  const result = await updateFarmerSettings({
    farmerId: workspace.farmerProfileId,
    maxVisitorsPerSession: parsed.data.maxVisitorsPerSession,
    isAcceptingBookings: parsed.data.isAcceptingBookings === "on",
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer/availability");
  revalidatePath("/farmer");
  return { successMessage: "Availability settings saved." };
}

export async function setAvailabilityBlockAction(
  _prevState: FarmerActionState,
  formData: FormData
): Promise<FarmerActionState> {
  const ctx = await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = availabilityBlockSchema.safeParse({
    blockDate: formText(formData, "blockDate"),
    reason: formText(formData, "reason"),
    isBlocked: formData.get("isBlocked") ?? "true",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the date." };
  }

  const workspace = await getFarmerWorkspace(ctx.userId);
  if (!workspace.farmerProfileId) {
    return { error: "Your farmer profile is not set up yet." };
  }

  const result = await setAvailabilityBlock({
    farmerId: workspace.farmerProfileId,
    blockDate: parsed.data.blockDate,
    isBlocked: parsed.data.isBlocked === "true",
    reason: parsed.data.reason || null,
    createdBy: ctx.userId,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer/availability");
  return {
    successMessage:
      parsed.data.isBlocked === "true"
        ? "Date blocked. New requests for that day will be refused."
        : "Date reopened for requests.",
  };
}
