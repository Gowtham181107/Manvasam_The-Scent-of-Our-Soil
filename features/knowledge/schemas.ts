import { z } from "zod";
import {
  CONSENT_AGREEMENT_TYPES,
  KNOWLEDGE_PERMISSION_LEVELS,
} from "@/types/domain";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

export const knowledgeEntrySchema = z.object({
  villageId: z.string().uuid("Select a village."),
  titleEn: z
    .string()
    .trim()
    .min(3, "Give the knowledge entry a title.")
    .max(160, "Keep the title under 160 characters."),
  titleTa: optionalText(160),
  titleHi: optionalText(160),
  summary: z
    .string()
    .trim()
    .min(10, "Describe the knowledge in at least 10 characters.")
    .max(600, "Keep the summary under 600 characters."),
  body: optionalText(4000),
  permissionLevel: z.enum(KNOWLEDGE_PERMISSION_LEVELS),
  attributionName: z
    .string()
    .trim()
    .min(2, "Name the knowledge custodian for attribution.")
    .max(120),
  attributionRole: optionalText(120),
  attributionConsent: z.literal("on").optional(),
  photographyAllowed: z.literal("on").optional(),
  recordingAllowed: z.literal("on").optional(),
  seasonNote: optionalText(240),
  consentAgreementId: z
    .string()
    .uuid()
    .optional()
    .or(z.literal("")),
});

export type KnowledgeEntryInput = z.infer<typeof knowledgeEntrySchema>;

export const consentAgreementSchema = z.object({
  villageId: z.string().uuid("Select a village."),
  agreementType: z.enum(CONSENT_AGREEMENT_TYPES),
  agreementVersion: z
    .string()
    .trim()
    .min(3, "State the agreement version.")
    .max(40),
  scopeSummary: z
    .string()
    .trim()
    .min(10, "Describe what is being consented to.")
    .max(600),
  evidenceReference: optionalText(240),
});

export const withdrawKnowledgeSchema = z.object({
  entryId: z.string().uuid(),
  reason: z
    .string()
    .trim()
    .min(5, "Give a short reason for withdrawal.")
    .max(400),
});

export const withdrawConsentSchema = z.object({
  consentId: z.string().uuid(),
  reason: z
    .string()
    .trim()
    .min(5, "Give a short reason for withdrawal.")
    .max(400),
});
