"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedContext, requirePortalRole } from "@/lib/rbac/guards";
import { getBookingByReference } from "@/features/bookings/repository";
import { createGrievance, createReview } from "./repository";

export interface FeedbackActionState {
  error?: string;
  successMessage?: string;
}

const FINISHED = ["completed", "settlement_pending", "settled"];

export async function submitReviewAction(
  _prevState: FeedbackActionState,
  formData: FormData
): Promise<FeedbackActionState> {
  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    "/bookings"
  );

  const reference = formData.get("bookingReference")?.toString();
  const rating = Number(formData.get("rating"));
  const authenticity = Number(formData.get("heritageAuthenticityRating"));
  const comment = formData.get("comment")?.toString() ?? "";

  if (!reference) return { error: "Missing booking." };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { error: "Choose a rating between 1 and 5." };
  }
  if (comment.length > 1000) {
    return { error: "Keep the comment under 1000 characters." };
  }

  const booking = await getBookingByReference(reference);
  if (!booking || booking.touristUserId !== ctx.userId) {
    return { error: "That booking is not yours." };
  }
  if (!FINISHED.includes(booking.status)) {
    return { error: "You can review a visit once it is completed." };
  }

  const result = await createReview({
    bookingId: booking.id,
    touristUserId: ctx.userId,
    villageId: booking.villageId,
    rating,
    heritageAuthenticityRating:
      Number.isInteger(authenticity) && authenticity >= 1 && authenticity <= 5
        ? authenticity
        : null,
    comment: comment || null,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/bookings/${reference}`);
  return { successMessage: "Thank you. Your review is recorded." };
}

export async function raiseGrievanceAction(
  _prevState: FeedbackActionState,
  formData: FormData
): Promise<FeedbackActionState> {
  const ctx = await requireAuthenticatedContext("/bookings");

  const reference = formData.get("bookingReference")?.toString() ?? "";
  const category = formData.get("category")?.toString() ?? "booking";
  const severity = formData.get("severity")?.toString() ?? "medium";
  const subject = formData.get("subject")?.toString() ?? "";
  const description = formData.get("description")?.toString() ?? "";

  if (subject.trim().length < 5) return { error: "Give the issue a short subject." };
  if (description.trim().length < 10) return { error: "Describe the issue briefly." };
  if (description.length > 1000) return { error: "Keep the description under 1000 characters." };

  const allowedSeverity = ["low", "medium", "high", "emergency"];
  if (!allowedSeverity.includes(severity)) return { error: "Choose a severity." };

  const booking = reference ? await getBookingByReference(reference) : null;

  const result = await createGrievance({
    reporterUserId: ctx.userId,
    bookingId: booking?.id ?? null,
    villageId: booking?.villageId ?? null,
    category,
    severity: severity as "low" | "medium" | "high" | "emergency",
    subject: subject.trim(),
    description: description.trim(),
  });

  if (!result.ok) return { error: result.error };

  revalidatePath("/admin/grievances");
  return { successMessage: "Grievance recorded. MANVASAM will review it." };
}
