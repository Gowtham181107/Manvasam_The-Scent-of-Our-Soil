import { z } from "zod";

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD form.");

export const bookingRequestSchema = z
  .object({
    villageId: z.string().uuid("Choose a village."),
    farmerId: z.string().uuid().optional().or(z.literal("")),
    accommodationId: z.string().uuid().optional().or(z.literal("")),
    microCircuitId: z.string().uuid().optional().or(z.literal("")),
    arrivalDate: isoDate,
    departureDate: isoDate,
    visitorCount: z.coerce
      .number()
      .int("Visitor count must be a whole number.")
      .min(1, "At least one visitor is required.")
      .max(20, "Small groups only: at most 20 visitors per request."),
    preferredLanguage: z.enum(["en", "ta", "hi"]).default("en"),
    languageAssistanceRequired: z.literal("on").optional(),
    dietaryNotes: z.string().trim().max(500).optional().or(z.literal("")),
    specialRequests: z.string().trim().max(1000).optional().or(z.literal("")),
    // One key per submission attempt. A retried submit (double click, refresh,
    // flaky network) carries the same key, so the database returns the original
    // request instead of creating a second one.
    idempotencyKey: z.string().trim().min(8).max(64).optional().or(z.literal("")),
  })
  .refine(
    (value) => new Date(value.departureDate) > new Date(value.arrivalDate),
    {
      message: "Departure must be after arrival.",
      path: ["departureDate"],
    }
  );

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;

export const hostDecisionSchema = z.object({
  bookingReference: z.string().trim().min(4, "Missing booking reference."),
  decision: z.enum(["accepted", "rejected"]),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export const cancelBookingSchema = z.object({
  bookingReference: z.string().trim().min(4, "Missing booking reference."),
  reason: z
    .string()
    .trim()
    .min(5, "Tell us briefly why you are cancelling.")
    .max(400),
});
