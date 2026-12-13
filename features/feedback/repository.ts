import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { failure, success, type DataResult } from "@/lib/data/result";

export interface ReviewInput {
  bookingId: string;
  touristUserId: string;
  villageId: string;
  rating: number;
  heritageAuthenticityRating: number | null;
  comment: string | null;
}

/**
 * One review per booking, enforced by a unique constraint. The RLS policy also
 * requires that the booking belongs to the reviewer and is finished, so a
 * visitor cannot review a trip they did not take.
 */
export async function createReview(
  input: ReviewInput
): Promise<DataResult<{ id: string }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return failure("Supabase is not configured.", "not_configured");

  const { data, error } = await supabase
    .from("reviews")
    .insert({
      booking_id: input.bookingId,
      tourist_user_id: input.touristUserId,
      village_id: input.villageId,
      rating: input.rating,
      heritage_authenticity_rating: input.heritageAuthenticityRating,
      comment: input.comment,
    })
    .select("id")
    .single();

  if (error || !data) {
    const message = error?.message ?? "";
    if (message.includes("duplicate key")) {
      return failure("You have already reviewed this visit.", "duplicate");
    }
    if (message.includes("row-level security")) {
      return failure(
        "A visit can only be reviewed by the visitor, once it is completed.",
        "not_permitted"
      );
    }
    return failure(message || "The review could not be saved.", "unknown");
  }

  return success(data);
}

export async function hasReviewForBooking(bookingId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;

  const { data, error } = await supabase
    .from("reviews")
    .select("id")
    .eq("booking_id", bookingId)
    .maybeSingle();

  return !error && Boolean(data);
}

export interface GrievanceInput {
  reporterUserId: string;
  bookingId: string | null;
  villageId: string | null;
  category: string;
  severity: "low" | "medium" | "high" | "emergency";
  subject: string;
  description: string;
}

/** Any party to a visit may raise a grievance; the reporter is the session user. */
export async function createGrievance(
  input: GrievanceInput
): Promise<DataResult<{ id: string }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return failure("Supabase is not configured.", "not_configured");

  const { data, error } = await supabase
    .from("grievances")
    .insert({
      reporter_user_id: input.reporterUserId,
      booking_id: input.bookingId,
      village_id: input.villageId,
      category: input.category,
      severity: input.severity,
      subject: input.subject,
      description: input.description,
    })
    .select("id")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "The grievance could not be recorded.", "unknown");
  }

  return success(data);
}
