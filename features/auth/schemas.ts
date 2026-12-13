import { z } from "zod";
import { SELF_REGISTRABLE_ROLES } from "@/lib/rbac/roles";

export const signInSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  redirectTo: z.string().optional(),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  phoneCountryCode: z
    .string()
    .trim()
    .regex(/^\+\d{1,4}$/, "Use an international code such as +91.")
    .default("+91"),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^[0-9]{6,15}$/, "Enter 6 to 15 digits without spaces.")
    .optional()
    .or(z.literal("")),
  intendedRole: z.enum(SELF_REGISTRABLE_ROLES as [string, ...string[]]),
  preferredLanguage: z.enum(["en", "ta", "hi"]).default("en"),
  consentAccepted: z.literal("on", {
    message: "Consent is required to create a MANVASAM account.",
  }),
});
