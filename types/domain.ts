import type { SupportedLocale } from "./i18n";

export const APP_ROLES = [
  "tourist",
  "mitra",
  "farmer",
  "host",
  "field_admin",
  "super_admin",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type AccountStatus =
  | "pending_approval"
  | "active"
  | "suspended"
  | "deactivated";

export type VerificationStatus =
  | "pending_verification"
  | "under_review"
  | "verified"
  | "rejected"
  | "suspended";

export type AccommodationType =
  | "homestay"
  | "farm_stay"
  | "hotel"
  | "guesthouse";

export type AuditSeverity = "info" | "warning" | "critical";

export type ExperienceCategory =
  | "agricultural_learning"
  | "seed_crop_knowledge"
  | "millet_food_workshop"
  | "traditional_craft"
  | "indigenous_farming"
  | "culinary_cultural"
  | "ecological_nature"
  | "knowledge_sharing";

export type BookingStatus =
  | "draft"
  | "submitted"
  | "capacity_validation"
  | "awaiting_host_response"
  | "awaiting_mitra_assignment"
  | "confirmed"
  | "payment_pending"
  | "partially_paid"
  | "in_progress"
  | "completed"
  | "settlement_pending"
  | "settled"
  | "cancelled"
  | "disputed";

export type AssignmentStatus =
  | "pending"
  | "accepted"
  | "in_progress"
  | "completed"
  | "rejected"
  | "reassigned";

export type PaymentMilestoneStage =
  | "before_visit"
  | "during_visit"
  | "after_visit";

export type TransactionStatus =
  | "pending"
  | "sandbox_authorized"
  | "sandbox_captured"
  | "failed"
  | "refunded";

export type SettlementStatus =
  | "pending"
  | "scheduled"
  | "settled_sandbox"
  | "on_hold"
  | "disputed";

export type GrievanceStatus =
  | "open"
  | "in_review"
  | "escalated"
  | "resolved"
  | "closed";

export type NotificationChannel = "in_app" | "email" | "sms" | "whatsapp";

export interface RoleDefinition {
  id: string;
  code: AppRole;
  name: string;
  description: string;
  portalPath: string;
  requiresAdminApproval: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phoneCountryCode: string;
  phoneNumber: string | null;
  preferredLanguage: SupportedLocale;
  primaryRole: AppRole;
  activeRoles: AppRole[];
  accountStatus: AccountStatus;
  consentAcceptedAt: string | null;
  privacyNoticeVersion: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Village {
  id: string;
  villageCode: string;
  slug: string;
  nameEn: string;
  nameTa: string;
  nameHi: string;
  district: string;
  state: string;
  regionClassification: string | null;
  latitude: number | null;
  longitude: number | null;
  taglineEn: string;
  taglineTa: string | null;
  taglineHi: string | null;
  heritageSummaryEn: string;
  heritageSummaryTa: string | null;
  heritageSummaryHi: string | null;
  agriculturalUniquenessEn: string;
  traditionalCrops: string[];
  traditionalCrafts: string[];
  supportedLanguages: string[];
  visitorGuidelines: string[];
  sustainabilityRestrictions: string[];
  dailyVisitorCapacity: number | null;
  seasonalAvailabilityNote: string | null;
  isPilot: boolean;
  isPublished: boolean;
  verificationStatus: VerificationStatus;
  readinessNotes: string | null;
  verifiedAt: string | null;
}

export interface FarmerProfile {
  id: string;
  userId: string;
  villageId: string;
  farmName: string | null;
  agriculturalSpeciality: string;
  traditionalPractices: string[];
  languagesSpoken: string[];
  hasSmartphoneAccess: boolean;
  assistedModeEnabled: boolean;
  preferredContactChannel: string;
  maxVisitorsPerSession: number | null;
  photographyAllowed: boolean;
  sensitiveKnowledgeRestricted: boolean;
  verificationStatus: VerificationStatus;
  isAcceptingBookings: boolean;
}

export interface HostProfile {
  id: string;
  userId: string;
  villageId: string;
  propertyName: string;
  accommodationType: AccommodationType;
  maxGuestCapacity: number | null;
  mealSupportAvailable: boolean;
  dietaryCapabilities: string[];
  accessibilityNotes: string | null;
  verificationStatus: VerificationStatus;
  isActiveListing: boolean;
}

export interface MitraProfile {
  id: string;
  userId: string;
  primaryVillageId: string;
  languagesSpoken: string[];
  transportCoordinationCapable: boolean;
  emergencyFirstAidTrained: boolean;
  availabilityStatus: "available" | "busy" | "unavailable" | "on_leave";
  verificationStatus: VerificationStatus;
  isActiveMitra: boolean;
}

export interface VillageExperience {
  id: string;
  villageId: string;
  farmerId: string | null;
  slug: string;
  titleEn: string;
  titleTa: string | null;
  titleHi: string | null;
  category: ExperienceCategory;
  descriptionEn: string;
  descriptionTa: string | null;
  descriptionHi: string | null;
  durationHours: number;
  maxParticipants: number | null;
  pricePerPersonInr: number | null;
  isPriceVerified: boolean;
  photographyAllowed: boolean;
  requiresMitraTranslation: boolean;
  seasonalNotes: string | null;
  imageUrl: string | null;
  verificationStatus: VerificationStatus;
  isActive: boolean;
}

export interface Accommodation {
  id: string;
  villageId: string;
  hostId: string | null;
  slug: string;
  name: string;
  accommodationType: AccommodationType;
  description: string;
  maxGuests: number | null;
  nightlyRateInr: number | null;
  isPriceVerified: boolean;
  amenities: string[];
  imageUrl: string | null;
  verificationStatus: VerificationStatus;
  isActive: boolean;
}

export interface FoodOffering {
  id: string;
  villageId: string;
  hostUserId: string | null;
  name: string;
  mealType: "breakfast" | "lunch" | "dinner" | "refreshment";
  dietaryTags: string[];
  description: string;
  pricePerPersonInr: number | null;
  isPriceVerified: boolean;
  imageUrl: string | null;
  verificationStatus: VerificationStatus;
  isActive: boolean;
}

export interface Attraction {
  id: string;
  villageId: string;
  name: string;
  category: string;
  description: string;
  distanceKm: number | null;
  estimatedTravelMinutes: number | null;
  accessPermissionRequired: boolean;
  accessNotes: string | null;
  isAuthorizedForTourism: boolean;
  latitude: number | null;
  longitude: number | null;
}

export interface MicroCircuit {
  id: string;
  villageId: string;
  slug: string;
  title: string;
  summary: string;
  morningPlan: string;
  afternoonPlan: string;
  eveningPlan: string;
  nightPlan: string | null;
  transportNotes: string | null;
  additionalPriceInr: number | null;
  isPriceVerified: boolean;
  verificationStatus: VerificationStatus;
  isActive: boolean;
}

export interface PaymentPolicy {
  id: string;
  villageId: string | null;
  beforeVisitPct: number;
  duringVisitPct: number;
  afterVisitPct: number;
  platformFeePct: number;
  isActive: boolean;
  notes: string | null;
}

export interface PaymentRecord {
  id: string;
  bookingId: string;
  transactionReference: string;
  milestoneStage: PaymentMilestoneStage;
  percentageApplied: number;
  amountInr: number;
  providerAdapter: string;
  isSandbox: boolean;
  transactionStatus: TransactionStatus;
  settlementStatus: SettlementStatus;
  refundStatus: string;
  paidAt: string | null;
  createdAt: string;
}

export interface Booking {
  id: string;
  bookingReference: string;
  touristUserId: string;
  villageId: string;
  farmerId: string | null;
  accommodationId: string | null;
  microCircuitId: string | null;
  arrivalDate: string;
  departureDate: string;
  visitorCount: number;
  preferredLanguage: SupportedLocale;
  languageAssistanceRequired: boolean;
  dietaryNotes: string | null;
  specialRequests: string | null;
  status: BookingStatus;
  quotationStatus: string;
  totalAmountInr: number;
  farmerAllocationInr: number;
  accommodationAllocationInr: number;
  mitraAllocationInr: number;
  transportAllocationInr: number;
  mealAllocationInr: number;
  platformFeeInr: number;
  hostDecision: "pending" | "accepted" | "rejected";
  hostDecidedAt: string | null;
  hostDecisionByUserId: string | null;
  hostDecisionMode: "direct_farmer" | "mitra_assisted" | null;
  hostConfirmationChannel: string | null;
  hostDecisionNote: string | null;
  /** When an unanswered request stops reserving capacity. Null once decided. */
  holdExpiresAt: string | null;
  completedAt: string | null;
  completionConfirmedAt: string | null;
  disputeOpenedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingAssignment {
  id: string;
  bookingId: string;
  mitraId: string;
  farmerId: string | null;
  assignmentType:
    | "tourist_coordination"
    | "farmer_onboarding"
    | "assisted_booking_confirmation"
    | "visit_execution";
  status: AssignmentStatus;
  meetingPoint: string | null;
  transportNotes: string | null;
  instructions: string | null;
  acceptedAt: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface AssistedFarmerAction {
  id: string;
  mitraProfileId: string;
  mitraUserId: string;
  farmerProfileId: string;
  bookingId: string | null;
  experienceId: string | null;
  actionType: string;
  farmerExplicitDecision:
    | "accepted"
    | "rejected"
    | "approved_listing"
    | "updated_availability"
    | "submitted_info";
  confirmationMethod:
    | "phone_call"
    | "in_person_visit"
    | "sms_reply"
    | "whatsapp_voice"
    | "written_consent";
  notes: string | null;
  recordedAt: string;
}

export interface NotificationRecord {
  id: string;
  recipientUserId: string;
  bookingId: string | null;
  eventType: string;
  channel: NotificationChannel;
  title: string;
  body: string;
  actionUrl: string | null;
  isRead: boolean;
  readAt: string | null;
  deliveryStatus: string;
  createdAt: string;
}

export interface GrievanceRecord {
  id: string;
  reporterUserId: string;
  bookingId: string | null;
  villageId: string | null;
  category: string;
  severity: "low" | "medium" | "high" | "emergency";
  subject: string;
  description: string;
  status: GrievanceStatus;
  assignedAdminId: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  bookingId: string;
  touristUserId: string;
  villageId: string;
  rating: number;
  heritageAuthenticityRating: number | null;
  comment: string | null;
  isPublished: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  actorRole: AppRole | null;
  action: string;
  entityType: string;
  entityId: string | null;
  severity: AuditSeverity;
  metadata: Record<string, unknown>;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Phase 2 — knowledge, consent and capacity
// ---------------------------------------------------------------------------

export const KNOWLEDGE_PERMISSION_LEVELS = [
  "public",
  "attributed_public",
  "on_request",
  "restricted",
  "sacred_excluded",
] as const;

export type KnowledgePermissionLevel =
  (typeof KNOWLEDGE_PERMISSION_LEVELS)[number];

/** Levels that may ever appear in a public listing. */
export const PUBLICLY_SHAREABLE_LEVELS: readonly KnowledgePermissionLevel[] = [
  "public",
  "attributed_public",
];

export const CONSENT_AGREEMENT_TYPES = [
  "participation",
  "knowledge_rights",
  "photography_recording",
  "accommodation_listing",
] as const;

export type ConsentAgreementType = (typeof CONSENT_AGREEMENT_TYPES)[number];

export interface ConsentAgreement {
  id: string;
  subjectUserId: string;
  villageId: string;
  agreementType: ConsentAgreementType;
  agreementVersion: string;
  scopeSummary: string;
  grantedAt: string;
  withdrawnAt: string | null;
  withdrawalReason: string | null;
  recordedBy: string | null;
  evidenceReference: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeEntry {
  id: string;
  villageId: string;
  farmerId: string;
  category: ExperienceCategory;
  titleEn: string;
  titleTa: string | null;
  titleHi: string | null;
  summary: string;
  body: string | null;
  permissionLevel: KnowledgePermissionLevel;
  attributionName: string;
  attributionRole: string | null;
  attributionConsent: boolean;
  photographyAllowed: boolean;
  recordingAllowed: boolean;
  seasonNote: string | null;
  consentAgreementId: string | null;
  isPublished: boolean;
  verificationStatus: VerificationStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
  withdrawnAt: string | null;
  withdrawalReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookingCapacityHold {
  id: string;
  bookingId: string;
  villageId: string;
  holdDate: string;
  seats: number;
  createdAt: string;
}

export interface AvailabilityBlock {
  id: string;
  entityType: "village" | "farmer" | "experience" | "accommodation" | "mitra";
  entityId: string;
  blockDate: string;
  isBlocked: boolean;
  remainingCapacity: number | null;
  reason: string | null;
  createdBy: string | null;
}

/** Nightly seat picture for one village date, as shown before booking. */
export interface CapacitySnapshot {
  holdDate: string;
  capacity: number | null;
  held: number;
  remaining: number | null;
  isBlocked: boolean;
}
