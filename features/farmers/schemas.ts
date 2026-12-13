import { z } from "zod";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);

export { slugify };

export const experienceSchema = z.object({
  titleEn: z
    .string()
    .trim()
    .min(4, "Give the experience a title.")
    .max(140, "Keep the title under 140 characters."),
  category: z.enum([
    "agricultural_learning",
    "seed_crop_knowledge",
    "millet_food_workshop",
    "traditional_craft",
    "indigenous_farming",
    "culinary_cultural",
    "ecological_nature",
    "knowledge_sharing",
  ]),
  durationHours: z.coerce
    .number()
    .min(0.5, "An experience must last at least half an hour.")
    .max(12, "Keep an experience within a day."),
  maxParticipants: z.coerce
    .number()
    .int()
    .min(1, "At least one participant.")
    .max(50, "At most 50 participants per session."),
  descriptionEn: z
    .string()
    .trim()
    .min(20, "Describe what the visitor will actually do (20 characters or more).")
    .max(1200),
  photographyAllowed: z.literal("on").optional(),
  requiresMitraTranslation: z.literal("on").optional(),
});

export const accommodationSchema = z.object({
  name: z.string().trim().min(3, "Name the stay.").max(120),
  accommodationType: z.enum(["homestay", "farm_stay", "hotel", "guesthouse"]),
  description: z.string().trim().min(20, "Describe the stay in 20 characters or more.").max(1200),
  maxGuests: z.coerce.number().int().min(1, "At least one guest.").max(30),
  amenities: z.string().trim().max(300).optional().or(z.literal("")),
});

export const farmerSettingsSchema = z.object({
  maxVisitorsPerSession: z.coerce
    .number()
    .int()
    .min(1, "At least one visitor.")
    .max(50, "At most 50 visitors per session."),
  isAcceptingBookings: z.literal("on").optional(),
});

export const availabilityBlockSchema = z.object({
  blockDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
  reason: z.string().trim().max(200).optional().or(z.literal("")),
  isBlocked: z.enum(["true", "false"]).default("true"),
});
