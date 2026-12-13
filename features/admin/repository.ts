import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { failure, success, type DataResult } from "@/lib/data/result";
import { listVisibleBookings } from "@/features/bookings/repository";
import type { Booking, VerificationStatus } from "@/types/domain";

export type VerifiableKind =
  | "farmer"
  | "host"
  | "mitra"
  | "experience"
  | "accommodation"
  | "food"
  | "knowledge";

export interface VerificationItem {
  kind: VerifiableKind;
  id: string;
  title: string;
  subtitle: string | null;
  status: VerificationStatus;
  submittedAt: string;
}

export interface MitraOption {
  id: string;
  name: string;
  villageName: string | null;
  languages: string[];
  isActive: boolean;
  activeAssignments: number;
}

export interface GrievanceItem {
  id: string;
  subject: string;
  description: string;
  category: string;
  severity: string;
  status: string;
  createdAt: string;
  reporterLabel: string;
  resolutionNotes: string | null;
}

export interface VillageImpact {
  villageId: string;
  villageName: string;
  bookings: number;
  visitors: number;
  confirmedBookings: number;
  verifiedExperiences: number;
  verifiedStays: number;
  knowledgeEntries: number;
  custodians: number;
  reviews: number;
  avgRating: number | null;
  /**
   * The village's configured daily visitor capacity. `null` means no aggregate
   * cap is configured, so only the per-request host limit applies — the interface
   * surfaces that rather than implying a cap exists.
   */
  dailyVisitorCapacity: number | null;
  /** Village-level readiness, distinct from each row's own verification. */
  verificationStatus: string;
}

export interface ImpactSummary {
  villages: VillageImpact[];
  totals: {
    bookings: number;
    visitors: number;
    verifiedOfferings: number;
    knowledgeEntries: number;
    openGrievances: number;
  };
}

/**
 * Everything waiting on an administrator, across every verifiable entity.
 * Row Level Security lets an administrator read all of these; nothing here is
 * reachable by a farmer, host, Mitra or tourist.
 */
export async function listPendingVerifications(): Promise<VerificationItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const [farmers, hosts, mitras, experiences, stays, food, knowledge, villages] =
    await Promise.all([
      supabase
        .from("farmer_profiles")
        .select("id, village_id, farm_name, agricultural_speciality, verification_status, created_at")
        .neq("verification_status", "verified")
        .is("deleted_at", null),
      supabase
        .from("host_profiles")
        .select("id, village_id, property_name, accommodation_type, verification_status, created_at")
        .neq("verification_status", "verified")
        .is("deleted_at", null),
      supabase
        .from("mitra_profiles")
        .select("id, primary_village_id, verification_status, created_at")
        .neq("verification_status", "verified")
        .is("deleted_at", null),
      supabase
        .from("village_experiences")
        .select("id, village_id, title_en, verification_status, created_at")
        .neq("verification_status", "verified")
        .is("deleted_at", null),
      supabase
        .from("accommodations")
        .select("id, village_id, name, verification_status, created_at")
        .neq("verification_status", "verified")
        .is("deleted_at", null),
      supabase
        .from("food_offerings")
        .select("id, village_id, name, verification_status, created_at")
        .neq("verification_status", "verified")
        .is("deleted_at", null),
      supabase
        .from("knowledge_entries")
        .select("id, village_id, title_en, verification_status, created_at")
        .neq("verification_status", "verified")
        .is("deleted_at", null),
      supabase.from("villages").select("id, name_en"),
    ]);

  const villageName = new Map((villages.data ?? []).map((row) => [row.id, row.name_en]));

  const items: VerificationItem[] = [];

  for (const row of farmers.data ?? []) {
    items.push({
      kind: "farmer",
      id: row.id,
      title: row.farm_name ?? "Farmer / knowledge custodian",
      subtitle: villageName.get(row.village_id) ?? row.agricultural_speciality,
      status: row.verification_status,
      submittedAt: row.created_at,
    });
  }

  for (const row of hosts.data ?? []) {
    items.push({
      kind: "host",
      id: row.id,
      title: row.property_name,
      subtitle: villageName.get(row.village_id) ?? row.accommodation_type,
      status: row.verification_status,
      submittedAt: row.created_at,
    });
  }

  for (const row of mitras.data ?? []) {
    items.push({
      kind: "mitra",
      id: row.id,
      title: "MANVASAM Mitra",
      subtitle: villageName.get(row.primary_village_id) ?? null,
      status: row.verification_status,
      submittedAt: row.created_at,
    });
  }

  for (const row of experiences.data ?? []) {
    items.push({
      kind: "experience",
      id: row.id,
      title: row.title_en,
      subtitle: villageName.get(row.village_id) ?? null,
      status: row.verification_status,
      submittedAt: row.created_at,
    });
  }

  for (const row of stays.data ?? []) {
    items.push({
      kind: "accommodation",
      id: row.id,
      title: row.name,
      subtitle: villageName.get(row.village_id) ?? null,
      status: row.verification_status,
      submittedAt: row.created_at,
    });
  }

  for (const row of food.data ?? []) {
    items.push({
      kind: "food",
      id: row.id,
      title: row.name,
      subtitle: villageName.get(row.village_id) ?? null,
      status: row.verification_status,
      submittedAt: row.created_at,
    });
  }

  for (const row of knowledge.data ?? []) {
    items.push({
      kind: "knowledge",
      id: row.id,
      title: row.title_en,
      subtitle: villageName.get(row.village_id) ?? null,
      status: row.verification_status,
      submittedAt: row.created_at,
    });
  }

  return items.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
}

const TABLES: Record<VerifiableKind, "farmer_profiles" | "host_profiles" | "mitra_profiles" | "village_experiences" | "accommodations" | "food_offerings" | "knowledge_entries"> = {
  farmer: "farmer_profiles",
  host: "host_profiles",
  mitra: "mitra_profiles",
  experience: "village_experiences",
  accommodation: "accommodations",
  food: "food_offerings",
  knowledge: "knowledge_entries",
};

/**
 * Records an administrator decision. The database guard allows this only for an
 * administrator; a farmer or host attempting the same update is refused.
 */
export async function recordVerification(input: {
  kind: VerifiableKind;
  id: string;
  decision: VerificationStatus;
  adminUserId: string;
}): Promise<DataResult<{ id: string }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return failure("Supabase is not configured.", "not_configured");

  const table = TABLES[input.kind];
  const now = new Date().toISOString();

  const patch: Record<string, unknown> = { verification_status: input.decision };

  if (input.kind === "farmer" || input.kind === "host") {
    patch.verified_by = input.adminUserId;
    patch.verified_at = input.decision === "verified" ? now : null;
  }
  if (input.kind === "mitra") {
    patch.approved_by = input.adminUserId;
    patch.approved_at = input.decision === "verified" ? now : null;
    patch.is_active_mitra = input.decision === "verified";
  }
  if (input.kind === "knowledge") {
    patch.reviewed_by = input.adminUserId;
    patch.reviewed_at = now;
    // A rejected or suspended entry is never left published.
    patch.is_published = input.decision === "verified";
  }
  if (input.kind === "experience" || input.kind === "accommodation" || input.kind === "food") {
    // Activation is the administrator's call, and only for a verified listing.
    patch.is_active = input.decision === "verified";
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.from(table) as any)
    .update(patch)
    .eq("id", input.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return failure(
      error.message.includes("Only authorised administrators")
        ? "Only an administrator can change verification."
        : error.message,
      "verification_failed"
    );
  }

  if (!data) return failure("That record was not found.", "not_found");
  return success(data as { id: string });
}

export async function listMitraOptions(): Promise<MitraOption[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data: mitras } = await supabase
    .from("mitra_profiles")
    .select("id, user_id, primary_village_id, languages_spoken, is_active_mitra")
    .is("deleted_at", null);

  if (!mitras || mitras.length === 0) return [];

  const [{ data: profiles }, { data: villages }, { data: assignments }] = await Promise.all([
    supabase.from("user_profiles").select("id, full_name").in(
      "id",
      mitras.map((row) => row.user_id)
    ),
    supabase.from("villages").select("id, name_en"),
    supabase.from("booking_assignments").select("mitra_id, status"),
  ]);

  const nameById = new Map((profiles ?? []).map((row) => [row.id, row.full_name]));
  const villageById = new Map((villages ?? []).map((row) => [row.id, row.name_en]));

  return mitras.map((row) => ({
    id: row.id,
    name: nameById.get(row.user_id) ?? "MANVASAM Mitra",
    villageName: villageById.get(row.primary_village_id) ?? null,
    languages: row.languages_spoken,
    isActive: row.is_active_mitra,
    activeAssignments: (assignments ?? []).filter(
      (item) => item.mitra_id === row.id && item.status !== "completed" && item.status !== "rejected"
    ).length,
  }));
}

/** Booking oversight: an administrator sees every booking through RLS. */
export async function listAllBookings(): Promise<Booking[]> {
  return listVisibleBookings();
}

export async function assignMitra(input: {
  bookingId: string;
  mitraId: string;
  farmerId: string | null;
  adminUserId: string;
  instructions: string | null;
}): Promise<DataResult<{ id: string }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return failure("Supabase is not configured.", "not_configured");

  const { data, error } = await supabase
    .from("booking_assignments")
    .insert({
      booking_id: input.bookingId,
      mitra_id: input.mitraId,
      farmer_id: input.farmerId,
      assignment_type: "visit_execution",
      status: "pending",
      assigned_by: input.adminUserId,
      instructions: input.instructions,
    })
    .select("id")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "The assignment could not be created.", "assign_failed");
  }

  return success(data);
}

export async function listGrievances(): Promise<GrievanceItem[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("grievances")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (!data) return [];

  return data.map((row) => ({
    id: row.id,
    subject: row.subject,
    description: row.description,
    category: row.category,
    severity: row.severity,
    status: row.status,
    createdAt: row.created_at,
    reporterLabel: row.reporter_user_id.slice(0, 8),
    resolutionNotes: row.resolution_notes,
  }));
}

export async function updateGrievance(input: {
  id: string;
  status: string;
  resolutionNotes: string | null;
}): Promise<DataResult<{ id: string }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return failure("Supabase is not configured.", "not_configured");

  const { data, error } = await supabase
    .from("grievances")
    .update({
      status: input.status as "open" | "in_review" | "escalated" | "resolved" | "closed",
      resolution_notes: input.resolutionNotes,
      resolved_at: input.status === "resolved" ? new Date().toISOString() : null,
    })
    .eq("id", input.id)
    .select("id")
    .single();

  if (error || !data) {
    return failure(error?.message ?? "The grievance could not be updated.", "update_failed");
  }

  return success(data);
}

/**
 * Community impact per village. Counts come from stored rows only: nothing is
 * extrapolated, and an empty village reports zero rather than an estimate.
 */
export async function getImpactSummary(): Promise<ImpactSummary> {
  const supabase = await createSupabaseServerClient();
  const empty: ImpactSummary = {
    villages: [],
    totals: { bookings: 0, visitors: 0, verifiedOfferings: 0, knowledgeEntries: 0, openGrievances: 0 },
  };
  if (!supabase) return empty;

  const [villages, bookings, experiences, stays, knowledge, farmers, grievances, reviews] =
    await Promise.all([
      supabase.from("villages").select("id, name_en, daily_visitor_capacity, verification_status").is("deleted_at", null),
      supabase.from("bookings").select("village_id, visitor_count, status"),
      supabase.from("village_experiences").select("village_id, verification_status").is("deleted_at", null),
      supabase.from("accommodations").select("village_id, verification_status").is("deleted_at", null),
      supabase.from("knowledge_entries").select("village_id, is_published").is("deleted_at", null),
      supabase.from("farmer_profiles").select("village_id, verification_status").is("deleted_at", null),
      supabase.from("grievances").select("status"),
      supabase.from("reviews").select("village_id, rating").eq("is_published", true),
    ]);

  const list = villages.data ?? [];

  const summary: VillageImpact[] = list.map((village) => {
    const villageBookings = (bookings.data ?? []).filter((row) => row.village_id === village.id);
    return {
      villageId: village.id,
      villageName: village.name_en,
      bookings: villageBookings.length,
      visitors: villageBookings.reduce((sum, row) => sum + row.visitor_count, 0),
      confirmedBookings: villageBookings.filter((row) =>
        ["confirmed", "in_progress", "completed", "settled", "settlement_pending"].includes(row.status)
      ).length,
      verifiedExperiences: (experiences.data ?? []).filter(
        (row) => row.village_id === village.id && row.verification_status === "verified"
      ).length,
      verifiedStays: (stays.data ?? []).filter(
        (row) => row.village_id === village.id && row.verification_status === "verified"
      ).length,
      knowledgeEntries: (knowledge.data ?? []).filter(
        (row) => row.village_id === village.id && row.is_published
      ).length,
      custodians: (farmers.data ?? []).filter(
        (row) => row.village_id === village.id && row.verification_status === "verified"
      ).length,
      reviews: (reviews.data ?? []).filter((row) => row.village_id === village.id).length,
      dailyVisitorCapacity:
        "daily_visitor_capacity" in village && village.daily_visitor_capacity !== null
          ? Number(village.daily_visitor_capacity)
          : null,
      verificationStatus:
        "verification_status" in village ? String(village.verification_status) : "pending_verification",
      avgRating: (() => {
        const rated = (reviews.data ?? []).filter((row) => row.village_id === village.id);
        if (rated.length === 0) return null;
        const total = rated.reduce((sum, row) => sum + row.rating, 0);
        return Math.round((total / rated.length) * 10) / 10;
      })(),
    };
  });

  return {
    villages: summary,
    totals: {
      bookings: summary.reduce((sum, row) => sum + row.bookings, 0),
      visitors: summary.reduce((sum, row) => sum + row.visitors, 0),
      verifiedOfferings: summary.reduce(
        (sum, row) => sum + row.verifiedExperiences + row.verifiedStays,
        0
      ),
      knowledgeEntries: summary.reduce((sum, row) => sum + row.knowledgeEntries, 0),
      openGrievances: (grievances.data ?? []).filter(
        (row) => row.status === "open" || row.status === "in_review" || row.status === "escalated"
      ).length,
    },
  };
}

export interface AuditEvent {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  severity: "info" | "warning" | "critical";
  actorRole: string | null;
  createdAt: string;
}

/**
 * The accountability trail.
 *
 * Reads `audit_logs`, which the schema writes to through triggers and server
 * actions; the portal never writes to it directly. Row Level Security limits the
 * rows to administrators, so this is the same data the database considers
 * reviewable by the caller — nothing is filtered or embellished here.
 */
export async function listRecentAuditEvents(limit = 12): Promise<AuditEvent[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("audit_logs")
    .select("id, action, entity_type, entity_id, severity, actor_role, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    action: row.action,
    entityType: row.entity_type,
    entityId: row.entity_id,
    severity: row.severity,
    actorRole: row.actor_role,
    createdAt: row.created_at,
  }));
}
