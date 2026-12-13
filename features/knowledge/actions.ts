"use server";

import { formText } from "@/lib/forms/form-data";

import { revalidatePath } from "next/cache";
import { requirePortalRole } from "@/lib/rbac/guards";
import {
  createKnowledgeEntry,
  getCustodianContext,
  recordConsentAgreement,
  updateKnowledgeEntry,
  withdrawConsentAgreement,
  withdrawKnowledgeEntry,
} from "./repository";
import {
  consentAgreementSchema,
  knowledgeEntrySchema,
  withdrawConsentSchema,
  withdrawKnowledgeSchema,
} from "./schemas";

export interface KnowledgeActionState {
  error?: string;
  successMessage?: string;
}

const CUSTODIAN_ROLES = [
  "farmer",
  "host",
  "field_admin",
  "super_admin",
] as const;

/**
 * Custodians record knowledge themselves; administrators may record it on a
 * custodian's behalf only through the same validated path. Nothing here decides
 * publication: the database refuses public levels without a consent agreement.
 */
export async function createKnowledgeEntryAction(
  _prevState: KnowledgeActionState,
  formData: FormData
): Promise<KnowledgeActionState> {
  const ctx = await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = knowledgeEntrySchema.safeParse({
    villageId: formText(formData, "villageId"),
    titleEn: formText(formData, "titleEn"),
    titleTa: formText(formData, "titleTa"),
    titleHi: formText(formData, "titleHi"),
    summary: formText(formData, "summary"),
    body: formText(formData, "body"),
    permissionLevel: formText(formData, "permissionLevel"),
    attributionName: formText(formData, "attributionName"),
    attributionRole: formText(formData, "attributionRole"),
    attributionConsent: formText(formData, "attributionConsent"),
    photographyAllowed: formText(formData, "photographyAllowed"),
    recordingAllowed: formText(formData, "recordingAllowed"),
    seasonNote: formText(formData, "seasonNote"),
    consentAgreementId: formText(formData, "consentAgreementId"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the entry details." };
  }

  const custodian = await getCustodianContext(ctx.userId);
  if (!custodian) {
    return {
      error:
        "Your farmer profile is not set up yet, so a knowledge entry cannot be attributed to you.",
    };
  }

  const result = await createKnowledgeEntry({
    village_id: parsed.data.villageId,
    farmer_id: custodian.farmerProfileId,
    title_en: parsed.data.titleEn,
    title_ta: parsed.data.titleTa || null,
    title_hi: parsed.data.titleHi || null,
    summary: parsed.data.summary,
    body: parsed.data.body || null,
    permission_level: parsed.data.permissionLevel,
    attribution_name: parsed.data.attributionName,
    attribution_role: parsed.data.attributionRole || null,
    attribution_consent: parsed.data.attributionConsent === "on",
    photography_allowed: parsed.data.photographyAllowed === "on",
    recording_allowed: parsed.data.recordingAllowed === "on",
    season_note: parsed.data.seasonNote || null,
    consent_agreement_id: parsed.data.consentAgreementId || null,
    // Publication and verification are administrator actions, not the author's.
    is_published: false,
    verification_status: "pending_verification",
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer");
  revalidatePath("/farmer/knowledge");
  return {
    successMessage:
      "Knowledge entry saved. It stays unpublished until an administrator verifies it.",
  };
}

export async function recordConsentAction(
  _prevState: KnowledgeActionState,
  formData: FormData
): Promise<KnowledgeActionState> {
  const ctx = await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = consentAgreementSchema.safeParse({
    villageId: formText(formData, "villageId"),
    agreementType: formText(formData, "agreementType"),
    agreementVersion: formText(formData, "agreementVersion"),
    scopeSummary: formText(formData, "scopeSummary"),
    evidenceReference: formText(formData, "evidenceReference"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the consent details." };
  }

  const result = await recordConsentAgreement({
    subject_user_id: ctx.userId,
    village_id: parsed.data.villageId,
    agreement_type: parsed.data.agreementType,
    agreement_version: parsed.data.agreementVersion,
    scope_summary: parsed.data.scopeSummary,
    evidence_reference: parsed.data.evidenceReference || null,
    recorded_by: ctx.userId,
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer");
  return { successMessage: "Consent recorded. You can withdraw it at any time." };
}

export async function withdrawKnowledgeEntryAction(
  _prevState: KnowledgeActionState,
  formData: FormData
): Promise<KnowledgeActionState> {
  await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = withdrawKnowledgeSchema.safeParse({
    entryId: formText(formData, "entryId"),
    reason: formText(formData, "reason"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the withdrawal details." };
  }

  const result = await withdrawKnowledgeEntry(parsed.data.entryId, parsed.data.reason);
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer");
  revalidatePath("/farmer/knowledge");
  return { successMessage: "Entry withdrawn and unpublished." };
}

export async function withdrawConsentAction(
  _prevState: KnowledgeActionState,
  formData: FormData
): Promise<KnowledgeActionState> {
  await requirePortalRole([...CUSTODIAN_ROLES], "/farmer");

  const parsed = withdrawConsentSchema.safeParse({
    consentId: formText(formData, "consentId"),
    reason: formText(formData, "reason"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the withdrawal details." };
  }

  const result = await withdrawConsentAgreement(
    parsed.data.consentId,
    parsed.data.reason
  );
  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/farmer");
  return { successMessage: "Consent withdrawn. Public entries must be re-consented." };
}

/**
 * Verification is an administrator decision. Kept here so the knowledge domain
 * owns its own publication rules in one place.
 */
export async function verifyKnowledgeEntryAction(
  _prevState: KnowledgeActionState,
  formData: FormData
): Promise<KnowledgeActionState> {
  await requirePortalRole(["field_admin", "super_admin"], "/admin");

  const entryId = formData.get("entryId")?.toString();
  const decision = formData.get("decision")?.toString();

  if (!entryId || (decision !== "verified" && decision !== "rejected")) {
    return { error: "Choose whether to verify or reject the entry." };
  }

  const result = await updateKnowledgeEntry(entryId, {
    verification_status: decision,
    is_published: decision === "verified",
    reviewed_at: new Date().toISOString(),
  });

  if (!result.ok) {
    return { error: result.error };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/knowledge");
  return {
    successMessage:
      decision === "verified" ? "Entry verified and published." : "Entry rejected.",
  };
}
