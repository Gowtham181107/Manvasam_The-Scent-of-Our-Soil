import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { failure, success, type DataResult } from "@/lib/data/result";
import type { Database } from "@/types/database";
import type { ConsentAgreement, KnowledgeEntry } from "@/types/domain";

type KnowledgeRow = Database["public"]["Tables"]["knowledge_entries"]["Row"];
type KnowledgeInsert = Database["public"]["Tables"]["knowledge_entries"]["Insert"];
type ConsentRow = Database["public"]["Tables"]["consent_agreements"]["Row"];
type ConsentInsert = Database["public"]["Tables"]["consent_agreements"]["Insert"];

function mapKnowledgeRow(row: KnowledgeRow): KnowledgeEntry {
  return {
    id: row.id,
    villageId: row.village_id,
    farmerId: row.farmer_id,
    category: row.category,
    titleEn: row.title_en,
    titleTa: row.title_ta,
    titleHi: row.title_hi,
    summary: row.summary,
    body: row.body,
    permissionLevel: row.permission_level,
    attributionName: row.attribution_name,
    attributionRole: row.attribution_role,
    attributionConsent: row.attribution_consent,
    photographyAllowed: row.photography_allowed,
    recordingAllowed: row.recording_allowed,
    seasonNote: row.season_note,
    consentAgreementId: row.consent_agreement_id,
    isPublished: row.is_published,
    verificationStatus: row.verification_status,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    withdrawnAt: row.withdrawn_at,
    withdrawalReason: row.withdrawal_reason,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface CustodianContext {
  farmerProfileId: string;
  villageId: string;
  farmName: string | null;
  isAcceptingBookings: boolean;
  maxVisitorsPerSession: number | null;
  verificationStatus: string;
}

/**
 * The signed-in user's farmer profile. Row Level Security already limits this
 * to the caller's own row; the explicit user_id filter keeps the intent visible.
 */
export async function getCustodianContext(
  userId: string
): Promise<CustodianContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("farmer_profiles")
    .select(
      "id, village_id, farm_name, is_accepting_bookings, max_visitors_per_session, verification_status"
    )
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;

  return {
    farmerProfileId: data.id,
    villageId: data.village_id,
    farmName: data.farm_name,
    isAcceptingBookings: data.is_accepting_bookings,
    maxVisitorsPerSession: data.max_visitors_per_session,
    verificationStatus: data.verification_status,
  };
}

export async function listKnowledgeEntriesForCustodian(): Promise<KnowledgeEntry[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("knowledge_entries")
    .select("*")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapKnowledgeRow);
}

/**
 * Only entries the database considers publicly shareable: published, verified,
 * not withdrawn, and at a public permission level.
 */
export async function listPublishedKnowledgeForVillage(
  villageId: string
): Promise<KnowledgeEntry[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("knowledge_entries")
    .select("*")
    .eq("village_id", villageId)
    .eq("is_published", true)
    .in("permission_level", ["public", "attributed_public"])
    .is("withdrawn_at", null)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapKnowledgeRow);
}

export async function getKnowledgeEntryById(
  id: string
): Promise<KnowledgeEntry | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("knowledge_entries")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (error || !data) return null;
  return mapKnowledgeRow(data);
}

export async function createKnowledgeEntry(
  input: KnowledgeInsert
): Promise<DataResult<KnowledgeEntry>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure(
      "Supabase is not configured, so the entry cannot be saved.",
      "not_configured"
    );
  }

  const { data, error } = await supabase
    .from("knowledge_entries")
    .insert(input)
    .select("*")
    .single();

  if (error || !data) {
    return failure(mapKnowledgeError(error?.message), mapKnowledgeCode(error?.message));
  }

  return success(mapKnowledgeRow(data));
}

export async function updateKnowledgeEntry(
  id: string,
  patch: Database["public"]["Tables"]["knowledge_entries"]["Update"]
): Promise<DataResult<KnowledgeEntry>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("knowledge_entries")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return failure(mapKnowledgeError(error?.message), mapKnowledgeCode(error?.message));
  }

  return success(mapKnowledgeRow(data));
}

/**
 * Withdrawal is the custodian's own control: the entry is unpublished and
 * stamped, never silently deleted, so the consent history survives.
 */
export async function withdrawKnowledgeEntry(
  id: string,
  reason: string
): Promise<DataResult<KnowledgeEntry>> {
  return updateKnowledgeEntry(id, {
    is_published: false,
    withdrawn_at: new Date().toISOString(),
    withdrawal_reason: reason,
  });
}

/** Consent agreements the signed-in custodian has granted and not withdrawn. */
export async function listConsentAgreements(): Promise<ConsentAgreement[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("consent_agreements")
    .select("*")
    .is("withdrawn_at", null)
    .order("granted_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapConsentRow);
}

function mapConsentRow(row: ConsentRow): ConsentAgreement {
  return {
    id: row.id,
    subjectUserId: row.subject_user_id,
    villageId: row.village_id,
    agreementType: row.agreement_type,
    agreementVersion: row.agreement_version,
    scopeSummary: row.scope_summary,
    grantedAt: row.granted_at,
    withdrawnAt: row.withdrawn_at,
    withdrawalReason: row.withdrawal_reason,
    recordedBy: row.recorded_by,
    evidenceReference: row.evidence_reference,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function recordConsentAgreement(
  input: ConsentInsert
): Promise<DataResult<ConsentRow>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("consent_agreements")
    .insert(input)
    .select("*")
    .single();

  if (error || !data) {
    return failure(
      error?.message ?? "The consent record could not be saved.",
      "unknown"
    );
  }

  return success(data);
}

export async function withdrawConsentAgreement(
  id: string,
  reason: string
): Promise<DataResult<ConsentRow>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return failure("Supabase is not configured.", "not_configured");
  }

  const { data, error } = await supabase
    .from("consent_agreements")
    .update({
      withdrawn_at: new Date().toISOString(),
      withdrawal_reason: reason,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return failure(
      error?.message ?? "The consent record could not be updated.",
      "unknown"
    );
  }

  return success(data);
}

function mapKnowledgeCode(message?: string): string {
  if (!message) return "unknown";
  if (message.includes("knowledge_public_requires_consent")) {
    return "consent_required";
  }
  if (message.includes("knowledge_sacred_never_published")) {
    return "sacred_excluded";
  }
  if (message.includes("row-level security")) {
    return "not_permitted";
  }
  return "unknown";
}

function mapKnowledgeError(message?: string): string {
  const code = mapKnowledgeCode(message);

  switch (code) {
    case "consent_required":
      return "Public sharing needs a recorded consent agreement. Record consent first, then publish.";
    case "sacred_excluded":
      return "Sacred or excluded knowledge can never be published on MANVASAM.";
    case "not_permitted":
      return "You do not have permission to change this knowledge entry.";
    default:
      return message ?? "The knowledge entry could not be saved.";
  }
}

export interface PublishedKnowledgeEntry extends KnowledgeEntry {
  villageNameEn: string;
  villageNameTa: string;
  villageSlug: string;
}

/**
 * The public archive, across every published village.
 *
 * Exactly the same filters as the per-village list — published, at a public
 * permission level, not withdrawn — so nothing reaches this page that the
 * village page would hide. Sacred and private levels can never match.
 */
export async function listPublishedKnowledge(): Promise<PublishedKnowledgeEntry[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: villages, error: villageError } = await supabase
    .from("villages")
    .select("id, slug, name_en, name_ta")
    .eq("is_published", true)
    .is("deleted_at", null);

  if (villageError || !villages || villages.length === 0) return [];

  const byId = new Map(villages.map((village) => [village.id, village]));

  const { data, error } = await supabase
    .from("knowledge_entries")
    .select("*")
    .in("village_id", villages.map((village) => village.id))
    .eq("is_published", true)
    .in("permission_level", ["public", "attributed_public"])
    .is("withdrawn_at", null)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  return data.flatMap((row) => {
    const village = byId.get(row.village_id);
    if (!village) return [];
    return [
      {
        ...mapKnowledgeRow(row),
        villageNameEn: village.name_en,
        villageNameTa: village.name_ta,
        villageSlug: village.slug,
      },
    ];
  });
}
