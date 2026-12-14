import type {
  AccommodationType,
  AccountStatus,
  AppRole,
  AssignmentStatus,
  AuditSeverity,
  BookingStatus,
  ConsentAgreementType,
  ExperienceCategory,
  GrievanceStatus,
  KnowledgePermissionLevel,
  NotificationChannel,
  PaymentMilestoneStage,
  SettlementStatus,
  TransactionStatus,
  VerificationStatus,
} from "./domain";
import type { SupportedLocale } from "./i18n";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      roles: {
        Row: {
          id: string;
          code: AppRole;
          name: string;
          description: string;
          portal_path: string;
          requires_admin_approval: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: AppRole;
          name: string;
          description: string;
          portal_path: string;
          requires_admin_approval?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          description?: string;
          portal_path?: string;
          requires_admin_approval?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
      permissions: {
        Row: {
          id: string;
          code: string;
          resource: string;
          action: string;
          description: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          resource: string;
          action: string;
          description: string;
          created_at?: string;
        };
        Update: {
          description?: string;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          role_id: string;
          permission_id: string;
          created_at: string;
        };
        Insert: {
          role_id: string;
          permission_id: string;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      user_profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          phone_country_code: string;
          phone_number: string | null;
          preferred_language: SupportedLocale;
          primary_role: AppRole;
          account_status: AccountStatus;
          consent_accepted_at: string | null;
          privacy_notice_version: string | null;
          emergency_contact_name: string | null;
          emergency_contact_phone: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          phone_country_code?: string;
          phone_number?: string | null;
          preferred_language?: SupportedLocale;
          primary_role?: AppRole;
          account_status?: AccountStatus;
          consent_accepted_at?: string | null;
          privacy_notice_version?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          full_name?: string;
          phone_country_code?: string;
          phone_number?: string | null;
          preferred_language?: SupportedLocale;
          primary_role?: AppRole;
          account_status?: AccountStatus;
          consent_accepted_at?: string | null;
          privacy_notice_version?: string | null;
          emergency_contact_name?: string | null;
          emergency_contact_phone?: string | null;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          user_id: string;
          role_code: AppRole;
          is_active: boolean;
          granted_by: string | null;
          granted_at: string | null;
          revoked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          role_code: AppRole;
          is_active?: boolean;
          granted_by?: string | null;
          granted_at?: string | null;
          revoked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          is_active?: boolean;
          granted_by?: string | null;
          granted_at?: string | null;
          revoked_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      villages: {
        Row: {
          id: string;
          village_code: string;
          slug: string;
          name_en: string;
          name_ta: string;
          name_hi: string;
          district: string;
          state: string;
          region_classification: string | null;
          latitude: number | null;
          longitude: number | null;
          tagline_en: string;
          tagline_ta: string | null;
          tagline_hi: string | null;
          heritage_summary_en: string;
          heritage_summary_ta: string | null;
          heritage_summary_hi: string | null;
          agricultural_uniqueness_en: string;
          traditional_crops: string[];
          traditional_crafts: string[];
          supported_languages: string[];
          visitor_guidelines: string[];
          sustainability_restrictions: string[];
          daily_visitor_capacity: number | null;
          seasonal_availability_note: string | null;
          is_pilot: boolean;
          is_published: boolean;
          verification_status: VerificationStatus;
          readiness_notes: string | null;
          verified_by: string | null;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          village_code: string;
          slug: string;
          name_en: string;
          name_ta: string;
          name_hi: string;
          district: string;
          state?: string;
          region_classification?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          tagline_en: string;
          tagline_ta?: string | null;
          tagline_hi?: string | null;
          heritage_summary_en: string;
          heritage_summary_ta?: string | null;
          heritage_summary_hi?: string | null;
          agricultural_uniqueness_en: string;
          traditional_crops?: string[];
          traditional_crafts?: string[];
          supported_languages?: string[];
          visitor_guidelines?: string[];
          sustainability_restrictions?: string[];
          daily_visitor_capacity?: number | null;
          seasonal_availability_note?: string | null;
          is_pilot?: boolean;
          is_published?: boolean;
          verification_status?: VerificationStatus;
          readiness_notes?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          name_en?: string;
          name_ta?: string;
          name_hi?: string;
          district?: string;
          region_classification?: string | null;
          latitude?: number | null;
          longitude?: number | null;
          tagline_en?: string;
          tagline_ta?: string | null;
          tagline_hi?: string | null;
          heritage_summary_en?: string;
          heritage_summary_ta?: string | null;
          heritage_summary_hi?: string | null;
          agricultural_uniqueness_en?: string;
          traditional_crops?: string[];
          traditional_crafts?: string[];
          supported_languages?: string[];
          visitor_guidelines?: string[];
          sustainability_restrictions?: string[];
          daily_visitor_capacity?: number | null;
          seasonal_availability_note?: string | null;
          is_pilot?: boolean;
          is_published?: boolean;
          verification_status?: VerificationStatus;
          readiness_notes?: string | null;
          verified_by?: string | null;
          verified_at?: string | null;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      farmer_profiles: {
        Row: {
          id: string;
          user_id: string;
          village_id: string;
          farm_name: string | null;
          agricultural_speciality: string;
          traditional_practices: string[];
          languages_spoken: string[];
          has_smartphone_access: boolean;
          assisted_mode_enabled: boolean;
          preferred_contact_channel: string;
          max_visitors_per_session: number | null;
          photography_allowed: boolean;
          sensitive_knowledge_restricted: boolean;
          verification_status: VerificationStatus;
          verification_metadata: Json;
          verified_by: string | null;
          verified_at: string | null;
          is_accepting_bookings: boolean;
          withdrawn_at: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          village_id: string;
          farm_name?: string | null;
          agricultural_speciality: string;
          traditional_practices?: string[];
          languages_spoken?: string[];
          has_smartphone_access?: boolean;
          assisted_mode_enabled?: boolean;
          preferred_contact_channel?: string;
          max_visitors_per_session?: number | null;
          photography_allowed?: boolean;
          sensitive_knowledge_restricted?: boolean;
          verification_status?: VerificationStatus;
          verification_metadata?: Json;
          verified_by?: string | null;
          verified_at?: string | null;
          is_accepting_bookings?: boolean;
          withdrawn_at?: string | null;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          farm_name?: string | null;
          agricultural_speciality?: string;
          traditional_practices?: string[];
          languages_spoken?: string[];
          has_smartphone_access?: boolean;
          assisted_mode_enabled?: boolean;
          preferred_contact_channel?: string;
          max_visitors_per_session?: number | null;
          photography_allowed?: boolean;
          sensitive_knowledge_restricted?: boolean;
          verification_status?: VerificationStatus;
          verification_metadata?: Json;
          verified_by?: string | null;
          verified_at?: string | null;
          is_accepting_bookings?: boolean;
          withdrawn_at?: string | null;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      host_profiles: {
        Row: {
          id: string;
          user_id: string;
          village_id: string;
          property_name: string;
          accommodation_type: AccommodationType;
          max_guest_capacity: number | null;
          meal_support_available: boolean;
          dietary_capabilities: string[];
          accessibility_notes: string | null;
          verification_status: VerificationStatus;
          verification_metadata: Json;
          verified_by: string | null;
          verified_at: string | null;
          is_active_listing: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          village_id: string;
          property_name: string;
          accommodation_type?: AccommodationType;
          max_guest_capacity?: number | null;
          meal_support_available?: boolean;
          dietary_capabilities?: string[];
          accessibility_notes?: string | null;
          verification_status?: VerificationStatus;
          verification_metadata?: Json;
          verified_by?: string | null;
          verified_at?: string | null;
          is_active_listing?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          property_name?: string;
          accommodation_type?: AccommodationType;
          max_guest_capacity?: number | null;
          meal_support_available?: boolean;
          dietary_capabilities?: string[];
          accessibility_notes?: string | null;
          verification_status?: VerificationStatus;
          verification_metadata?: Json;
          verified_by?: string | null;
          verified_at?: string | null;
          is_active_listing?: boolean;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      mitra_profiles: {
        Row: {
          id: string;
          user_id: string;
          primary_village_id: string;
          languages_spoken: string[];
          transport_coordination_capable: boolean;
          emergency_first_aid_trained: boolean;
          availability_status: "available" | "busy" | "unavailable" | "on_leave";
          verification_status: VerificationStatus;
          verification_metadata: Json;
          approved_by: string | null;
          approved_at: string | null;
          is_active_mitra: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          primary_village_id: string;
          languages_spoken?: string[];
          transport_coordination_capable?: boolean;
          emergency_first_aid_trained?: boolean;
          availability_status?: "available" | "busy" | "unavailable" | "on_leave";
          verification_status?: VerificationStatus;
          verification_metadata?: Json;
          approved_by?: string | null;
          approved_at?: string | null;
          is_active_mitra?: boolean;
          created_at?: string;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          primary_village_id?: string;
          languages_spoken?: string[];
          transport_coordination_capable?: boolean;
          emergency_first_aid_trained?: boolean;
          availability_status?: "available" | "busy" | "unavailable" | "on_leave";
          verification_status?: VerificationStatus;
          verification_metadata?: Json;
          approved_by?: string | null;
          approved_at?: string | null;
          is_active_mitra?: boolean;
          updated_at?: string;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_user_id: string | null;
          actor_role: AppRole | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          severity: AuditSeverity;
          metadata: Json;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_user_id?: string | null;
          actor_role?: AppRole | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          severity?: AuditSeverity;
          metadata?: Json;
          ip_address?: string | null;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: never;
        Relationships: [];
      };
      village_experiences: {
        Row: {
          id: string;
          village_id: string;
          farmer_id: string | null;
          slug: string;
          title_en: string;
          title_ta: string | null;
          title_hi: string | null;
          category: ExperienceCategory;
          description_en: string;
          description_ta: string | null;
          description_hi: string | null;
          duration_hours: number;
          max_participants: number | null;
          price_per_person_inr: number | null;
          is_price_verified: boolean;
          photography_allowed: boolean;
          requires_mitra_translation: boolean;
          seasonal_notes: string | null;
          image_url: string | null;
          verification_status: VerificationStatus;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          village_id: string;
          farmer_id?: string | null;
          slug: string;
          title_en: string;
          title_ta?: string | null;
          title_hi?: string | null;
          category: ExperienceCategory;
          description_en: string;
          description_ta?: string | null;
          description_hi?: string | null;
          duration_hours?: number;
          max_participants?: number | null;
          price_per_person_inr?: number | null;
          is_price_verified?: boolean;
          photography_allowed?: boolean;
          requires_mitra_translation?: boolean;
          seasonal_notes?: string | null;
          image_url?: string | null;
          verification_status?: VerificationStatus;
          is_active?: boolean;
        };
        Update: {
          title_en?: string;
          title_ta?: string | null;
          title_hi?: string | null;
          category?: ExperienceCategory;
          description_en?: string;
          duration_hours?: number;
          max_participants?: number | null;
          price_per_person_inr?: number | null;
          is_price_verified?: boolean;
          photography_allowed?: boolean;
          requires_mitra_translation?: boolean;
          seasonal_notes?: string | null;
          image_url?: string | null;
          verification_status?: VerificationStatus;
          is_active?: boolean;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      accommodations: {
        Row: {
          id: string;
          village_id: string;
          host_id: string | null;
          slug: string;
          name: string;
          accommodation_type: AccommodationType;
          description: string;
          max_guests: number | null;
          nightly_rate_inr: number | null;
          is_price_verified: boolean;
          amenities: string[];
          image_url: string | null;
          verification_status: VerificationStatus;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          village_id: string;
          host_id?: string | null;
          slug: string;
          name: string;
          accommodation_type?: AccommodationType;
          description: string;
          max_guests?: number | null;
          nightly_rate_inr?: number | null;
          is_price_verified?: boolean;
          amenities?: string[];
          image_url?: string | null;
          verification_status?: VerificationStatus;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          accommodation_type?: AccommodationType;
          description?: string;
          max_guests?: number | null;
          nightly_rate_inr?: number | null;
          is_price_verified?: boolean;
          amenities?: string[];
          image_url?: string | null;
          verification_status?: VerificationStatus;
          is_active?: boolean;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      food_offerings: {
        Row: {
          id: string;
          village_id: string;
          host_user_id: string | null;
          name: string;
          meal_type: "breakfast" | "lunch" | "dinner" | "refreshment";
          dietary_tags: string[];
          description: string;
          price_per_person_inr: number | null;
          is_price_verified: boolean;
          image_url: string | null;
          verification_status: VerificationStatus;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          village_id: string;
          host_user_id?: string | null;
          name: string;
          meal_type: "breakfast" | "lunch" | "dinner" | "refreshment";
          dietary_tags?: string[];
          description: string;
          price_per_person_inr?: number | null;
          is_price_verified?: boolean;
          image_url?: string | null;
          verification_status?: VerificationStatus;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          meal_type?: "breakfast" | "lunch" | "dinner" | "refreshment";
          dietary_tags?: string[];
          description?: string;
          price_per_person_inr?: number | null;
          is_price_verified?: boolean;
          verification_status?: VerificationStatus;
          is_active?: boolean;
        };
        Relationships: [];
      };
      attractions: {
        Row: {
          id: string;
          village_id: string;
          name: string;
          category: string;
          description: string;
          distance_km: number | null;
          estimated_travel_minutes: number | null;
          access_permission_required: boolean;
          access_notes: string | null;
          is_authorized_for_tourism: boolean;
          latitude: number | null;
          longitude: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          village_id: string;
          name: string;
          category: string;
          description: string;
          distance_km?: number | null;
          estimated_travel_minutes?: number | null;
          access_permission_required?: boolean;
          access_notes?: string | null;
          is_authorized_for_tourism?: boolean;
          latitude?: number | null;
          longitude?: number | null;
        };
        Update: {
          name?: string;
          category?: string;
          description?: string;
          is_authorized_for_tourism?: boolean;
          access_notes?: string | null;
        };
        Relationships: [];
      };
      micro_circuits: {
        Row: {
          id: string;
          village_id: string;
          slug: string;
          title: string;
          summary: string;
          morning_plan: string;
          afternoon_plan: string;
          evening_plan: string;
          night_plan: string | null;
          transport_notes: string | null;
          additional_price_inr: number | null;
          is_price_verified: boolean;
          verification_status: VerificationStatus;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          village_id: string;
          slug: string;
          title: string;
          summary: string;
          morning_plan: string;
          afternoon_plan: string;
          evening_plan: string;
          night_plan?: string | null;
          transport_notes?: string | null;
          additional_price_inr?: number | null;
          is_price_verified?: boolean;
          verification_status?: VerificationStatus;
          is_active?: boolean;
        };
        Update: {
          title?: string;
          summary?: string;
          morning_plan?: string;
          afternoon_plan?: string;
          evening_plan?: string;
          night_plan?: string | null;
          transport_notes?: string | null;
          additional_price_inr?: number | null;
          is_price_verified?: boolean;
          verification_status?: VerificationStatus;
          is_active?: boolean;
        };
        Relationships: [];
      };
      availability_blocks: {
        Row: {
          id: string;
          entity_type: "village" | "farmer" | "experience" | "accommodation" | "mitra";
          entity_id: string;
          block_date: string;
          is_blocked: boolean;
          remaining_capacity: number | null;
          reason: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          entity_type: "village" | "farmer" | "experience" | "accommodation" | "mitra";
          entity_id: string;
          block_date: string;
          is_blocked?: boolean;
          remaining_capacity?: number | null;
          reason?: string | null;
          created_by?: string | null;
        };
        Update: {
          is_blocked?: boolean;
          remaining_capacity?: number | null;
          reason?: string | null;
        };
        Relationships: [];
      };
      farmer_mitra_associations: {
        Row: {
          id: string;
          farmer_id: string;
          mitra_id: string;
          association_role: "primary" | "backup";
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          farmer_id: string;
          mitra_id: string;
          association_role?: "primary" | "backup";
          is_active?: boolean;
        };
        Update: {
          association_role?: "primary" | "backup";
          is_active?: boolean;
        };
        Relationships: [];
      };
      platform_payment_policies: {
        Row: {
          id: string;
          village_id: string | null;
          before_visit_pct: number;
          during_visit_pct: number;
          after_visit_pct: number;
          platform_fee_pct: number;
          tourist_payment_mode: Database["public"]["Enums"]["tourist_payment_mode"];
          farmer_advance_pct: number;
          farmer_final_pct: number;
          dispute_window_hours: number;
          is_active: boolean;
          notes: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          village_id?: string | null;
          before_visit_pct?: number;
          during_visit_pct?: number;
          after_visit_pct?: number;
          platform_fee_pct?: number;
          tourist_payment_mode?: Database["public"]["Enums"]["tourist_payment_mode"];
          farmer_advance_pct?: number;
          farmer_final_pct?: number;
          dispute_window_hours?: number;
          is_active?: boolean;
          notes?: string | null;
          updated_by?: string | null;
        };
        Update: {
          before_visit_pct?: number;
          during_visit_pct?: number;
          after_visit_pct?: number;
          platform_fee_pct?: number;
          tourist_payment_mode?: Database["public"]["Enums"]["tourist_payment_mode"];
          farmer_advance_pct?: number;
          farmer_final_pct?: number;
          dispute_window_hours?: number;
          is_active?: boolean;
          notes?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      bookings: {
        Row: {
          id: string;
          idempotency_key: string | null;
          booking_reference: string;
          tourist_user_id: string;
          village_id: string;
          farmer_id: string | null;
          accommodation_id: string | null;
          micro_circuit_id: string | null;
          arrival_date: string;
          departure_date: string;
          visitor_count: number;
          preferred_language: SupportedLocale;
          language_assistance_required: boolean;
          dietary_notes: string | null;
          special_requests: string | null;
          status: BookingStatus;
          quotation_status: string;
          total_amount_inr: number;
          farmer_allocation_inr: number;
          accommodation_allocation_inr: number;
          mitra_allocation_inr: number;
          transport_allocation_inr: number;
          meal_allocation_inr: number;
          platform_fee_inr: number;
          host_decision: "pending" | "accepted" | "rejected";
          host_decided_at: string | null;
          host_decision_by_user_id: string | null;
          host_decision_mode: "direct_farmer" | "mitra_assisted" | null;
          host_confirmation_channel: string | null;
          host_decision_note: string | null;
          cancellation_reason: string | null;
          cancelled_at: string | null;
          hold_expires_at: string | null;
          completed_at: string | null;
          completion_confirmed_at: string | null;
          dispute_opened_at: string | null;
          dispute_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          idempotency_key?: string | null;
          booking_reference: string;
          tourist_user_id: string;
          village_id: string;
          farmer_id?: string | null;
          accommodation_id?: string | null;
          micro_circuit_id?: string | null;
          arrival_date: string;
          departure_date: string;
          visitor_count: number;
          preferred_language?: SupportedLocale;
          language_assistance_required?: boolean;
          dietary_notes?: string | null;
          special_requests?: string | null;
          status?: BookingStatus;
          quotation_status?: string;
          total_amount_inr?: number;
          farmer_allocation_inr?: number;
          accommodation_allocation_inr?: number;
          mitra_allocation_inr?: number;
          transport_allocation_inr?: number;
          meal_allocation_inr?: number;
          platform_fee_inr?: number;
        };
        Update: {
          farmer_id?: string | null;
          status?: BookingStatus;
          host_decision?: "pending" | "accepted" | "rejected";
          host_decided_at?: string | null;
          host_decision_by_user_id?: string | null;
          host_decision_mode?: "direct_farmer" | "mitra_assisted" | null;
          host_confirmation_channel?: string | null;
          host_decision_note?: string | null;
          cancellation_reason?: string | null;
          cancelled_at?: string | null;
        };
        Relationships: [];
      };
      booking_experiences: {
        Row: {
          id: string;
          booking_id: string;
          experience_id: string;
          participant_count: number;
          unit_price_inr: number;
          line_total_inr: number;
        };
        Insert: {
          id?: string;
          booking_id: string;
          experience_id: string;
          participant_count: number;
          unit_price_inr?: number;
          line_total_inr?: number;
        };
        Update: {
          participant_count?: number;
        };
        Relationships: [];
      };
      booking_food_selections: {
        Row: {
          id: string;
          booking_id: string;
          food_offering_id: string;
          meal_count: number;
          unit_price_inr: number;
        };
        Insert: {
          id?: string;
          booking_id: string;
          food_offering_id: string;
          meal_count?: number;
          unit_price_inr?: number;
        };
        Update: {
          meal_count?: number;
        };
        Relationships: [];
      };
      booking_visitors: {
        Row: {
          id: string;
          booking_id: string;
          visitor_label: string;
          age_band: string | null;
          accessibility_or_dietary_note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          visitor_label: string;
          age_band?: string | null;
          accessibility_or_dietary_note?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      booking_assignments: {
        Row: {
          id: string;
          booking_id: string;
          mitra_id: string;
          farmer_id: string | null;
          assignment_type:
            | "tourist_coordination"
            | "farmer_onboarding"
            | "assisted_booking_confirmation"
            | "visit_execution";
          status: AssignmentStatus;
          meeting_point: string | null;
          transport_notes: string | null;
          instructions: string | null;
          assigned_by: string | null;
          accepted_at: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          mitra_id: string;
          farmer_id?: string | null;
          assignment_type?:
            | "tourist_coordination"
            | "farmer_onboarding"
            | "assisted_booking_confirmation"
            | "visit_execution";
          status?: AssignmentStatus;
          meeting_point?: string | null;
          transport_notes?: string | null;
          instructions?: string | null;
          assigned_by?: string | null;
        };
        Update: {
          status?: AssignmentStatus;
          meeting_point?: string | null;
          transport_notes?: string | null;
          instructions?: string | null;
          accepted_at?: string | null;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      assisted_farmer_actions: {
        Row: {
          id: string;
          mitra_profile_id: string;
          mitra_user_id: string;
          farmer_profile_id: string;
          booking_id: string | null;
          experience_id: string | null;
          action_type: string;
          farmer_explicit_decision:
            | "accepted"
            | "rejected"
            | "approved_listing"
            | "updated_availability"
            | "submitted_info";
          confirmation_method:
            | "phone_call"
            | "in_person_visit"
            | "sms_reply"
            | "whatsapp_voice"
            | "written_consent";
          notes: string | null;
          recorded_at: string;
        };
        Insert: {
          id?: string;
          mitra_profile_id: string;
          mitra_user_id: string;
          farmer_profile_id: string;
          booking_id?: string | null;
          experience_id?: string | null;
          action_type: string;
          farmer_explicit_decision:
            | "accepted"
            | "rejected"
            | "approved_listing"
            | "updated_availability"
            | "submitted_info";
          confirmation_method:
            | "phone_call"
            | "in_person_visit"
            | "sms_reply"
            | "whatsapp_voice"
            | "written_consent";
          notes?: string | null;
        };
        Update: never;
        Relationships: [];
      };
      platform_rate_card: {
        Row: {
          id: string;
          code: string;
          label: string;
          unit: "per_participant" | "per_night" | "per_visitor_day" | "per_booking";
          amount_inr: number;
          is_active: boolean;
          notes: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          label: string;
          unit: "per_participant" | "per_night" | "per_visitor_day" | "per_booking";
          amount_inr: number;
          is_active?: boolean;
          notes?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          amount_inr?: number;
          is_active?: boolean;
          notes?: string | null;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_orders: {
        Row: {
          id: string;
          booking_id: string;
          order_reference: string;
          provider: string;
          provider_order_id: string | null;
          amount_minor: number;
          currency: string;
          status: Database["public"]["Enums"]["payment_order_status"];
          idempotency_key: string;
          expires_at: string | null;
          paid_at: string | null;
          verified_at: string | null;
          verification_source: string | null;
          provider_payment_id: string | null;
          failure_reason: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          order_reference: string;
          provider: string;
          provider_order_id?: string | null;
          amount_minor: number;
          currency?: string;
          status?: Database["public"]["Enums"]["payment_order_status"];
          idempotency_key: string;
          expires_at?: string | null;
          paid_at?: string | null;
          verified_at?: string | null;
          verification_source?: string | null;
          provider_payment_id?: string | null;
          failure_reason?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: Database["public"]["Enums"]["payment_order_status"];
          provider_order_id?: string | null;
          provider_payment_id?: string | null;
          paid_at?: string | null;
          verified_at?: string | null;
          verification_source?: string | null;
          failure_reason?: string | null;
          metadata?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      farmer_settlement_ledger: {
        Row: {
          id: string;
          booking_id: string;
          farmer_id: string;
          payment_order_id: string | null;
          milestone: Database["public"]["Enums"]["settlement_milestone"];
          amount_minor: number;
          currency: string;
          status: Database["public"]["Enums"]["settlement_ledger_status"];
          provider_reference: string | null;
          idempotency_key: string;
          eligible_at: string;
          paid_at: string | null;
          failed_reason: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          farmer_id: string;
          payment_order_id?: string | null;
          milestone: Database["public"]["Enums"]["settlement_milestone"];
          amount_minor: number;
          currency?: string;
          status?: Database["public"]["Enums"]["settlement_ledger_status"];
          provider_reference?: string | null;
          idempotency_key: string;
          eligible_at?: string;
          paid_at?: string | null;
          failed_reason?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: Database["public"]["Enums"]["settlement_ledger_status"];
          provider_reference?: string | null;
          paid_at?: string | null;
          failed_reason?: string | null;
          metadata?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      payment_webhook_events: {
        Row: {
          id: string;
          provider: string;
          provider_event_id: string;
          event_type: string;
          signature_verified: boolean;
          payload: Json;
          processed_at: string | null;
          outcome: string | null;
          error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          provider: string;
          provider_event_id: string;
          event_type: string;
          signature_verified?: boolean;
          payload: Json;
          processed_at?: string | null;
          outcome?: string | null;
          error?: string | null;
          created_at?: string;
        };
        Update: {
          processed_at?: string | null;
          outcome?: string | null;
          error?: string | null;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          booking_id: string;
          transaction_reference: string;
          milestone_stage: PaymentMilestoneStage;
          percentage_applied: number;
          amount_inr: number;
          provider_adapter: string;
          is_sandbox: boolean;
          transaction_status: TransactionStatus;
          settlement_status: SettlementStatus;
          refund_status: string;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          transaction_reference: string;
          milestone_stage: PaymentMilestoneStage;
          percentage_applied: number;
          amount_inr?: number;
          provider_adapter?: string;
          is_sandbox?: boolean;
          transaction_status?: TransactionStatus;
          settlement_status?: SettlementStatus;
          refund_status?: string;
          paid_at?: string | null;
        };
        Update: {
          transaction_status?: TransactionStatus;
          settlement_status?: SettlementStatus;
          refund_status?: string;
          paid_at?: string | null;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          recipient_user_id: string;
          booking_id: string | null;
          event_type: string;
          channel: NotificationChannel;
          title: string;
          body: string;
          action_url: string | null;
          is_read: boolean;
          read_at: string | null;
          delivery_status: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_user_id: string;
          booking_id?: string | null;
          event_type: string;
          channel?: NotificationChannel;
          title: string;
          body: string;
          action_url?: string | null;
          is_read?: boolean;
          delivery_status?: string;
        };
        Update: {
          is_read?: boolean;
          read_at?: string | null;
        };
        Relationships: [];
      };
      grievances: {
        Row: {
          id: string;
          reporter_user_id: string;
          booking_id: string | null;
          village_id: string | null;
          category: string;
          severity: "low" | "medium" | "high" | "emergency";
          subject: string;
          description: string;
          status: GrievanceStatus;
          assigned_admin_id: string | null;
          resolution_notes: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_user_id: string;
          booking_id?: string | null;
          village_id?: string | null;
          category: string;
          severity?: "low" | "medium" | "high" | "emergency";
          subject: string;
          description: string;
          status?: GrievanceStatus;
        };
        Update: {
          status?: GrievanceStatus;
          assigned_admin_id?: string | null;
          resolution_notes?: string | null;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          booking_id: string;
          tourist_user_id: string;
          village_id: string;
          rating: number;
          heritage_authenticity_rating: number | null;
          comment: string | null;
          is_published: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          tourist_user_id: string;
          village_id: string;
          rating: number;
          heritage_authenticity_rating?: number | null;
          comment?: string | null;
          is_published?: boolean;
        };
        Update: {
          is_published?: boolean;
        };
        Relationships: [];
      };
      consent_agreements: {
        Row: {
          id: string;
          subject_user_id: string;
          village_id: string;
          agreement_type: ConsentAgreementType;
          agreement_version: string;
          scope_summary: string;
          granted_at: string;
          withdrawn_at: string | null;
          withdrawal_reason: string | null;
          recorded_by: string | null;
          evidence_reference: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          subject_user_id: string;
          village_id: string;
          agreement_type: ConsentAgreementType;
          agreement_version: string;
          scope_summary: string;
          granted_at?: string;
          withdrawn_at?: string | null;
          withdrawal_reason?: string | null;
          recorded_by?: string | null;
          evidence_reference?: string | null;
        };
        Update: {
          withdrawn_at?: string | null;
          withdrawal_reason?: string | null;
          evidence_reference?: string | null;
        };
        Relationships: [];
      };
      knowledge_entries: {
        Row: {
          id: string;
          village_id: string;
          farmer_id: string;
          category: ExperienceCategory;
          title_en: string;
          title_ta: string | null;
          title_hi: string | null;
          summary: string;
          body: string | null;
          permission_level: KnowledgePermissionLevel;
          attribution_name: string;
          attribution_role: string | null;
          attribution_consent: boolean;
          photography_allowed: boolean;
          recording_allowed: boolean;
          season_note: string | null;
          consent_agreement_id: string | null;
          is_published: boolean;
          verification_status: VerificationStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          withdrawn_at: string | null;
          withdrawal_reason: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          village_id: string;
          farmer_id: string;
          category?: ExperienceCategory;
          title_en: string;
          title_ta?: string | null;
          title_hi?: string | null;
          summary: string;
          body?: string | null;
          permission_level?: KnowledgePermissionLevel;
          attribution_name: string;
          attribution_role?: string | null;
          attribution_consent?: boolean;
          photography_allowed?: boolean;
          recording_allowed?: boolean;
          season_note?: string | null;
          consent_agreement_id?: string | null;
          is_published?: boolean;
          verification_status?: VerificationStatus;
        };
        Update: {
          category?: ExperienceCategory;
          title_en?: string;
          title_ta?: string | null;
          title_hi?: string | null;
          summary?: string;
          body?: string | null;
          permission_level?: KnowledgePermissionLevel;
          attribution_name?: string;
          attribution_role?: string | null;
          attribution_consent?: boolean;
          photography_allowed?: boolean;
          recording_allowed?: boolean;
          season_note?: string | null;
          consent_agreement_id?: string | null;
          is_published?: boolean;
          verification_status?: VerificationStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          withdrawn_at?: string | null;
          withdrawal_reason?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      booking_itinerary_items: {
        Row: {
          id: string;
          booking_id: string;
          slot: "morning" | "afternoon" | "evening" | "night";
          title: string;
          detail: string | null;
          is_verified: boolean;
          issued_by: string | null;
          issued_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          slot: "morning" | "afternoon" | "evening" | "night";
          title: string;
          detail?: string | null;
          is_verified?: boolean;
          issued_by?: string | null;
        };
        Update: {
          title?: string;
          detail?: string | null;
          is_verified?: boolean;
          issued_by?: string | null;
        };
        Relationships: [];
      };
      booking_capacity_holds: {
        Row: {
          id: string;
          booking_id: string;
          village_id: string;
          hold_date: string;
          seats: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          village_id: string;
          hold_date: string;
          seats: number;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: {
      village_custodian_public: {
        Row: {
          id: string;
          village_id: string;
          farm_name: string | null;
          agricultural_speciality: string;
          languages_spoken: string[];
          photography_allowed: boolean;
          max_visitors_per_session: number | null;
        };
        Relationships: [];
      };
      village_host_public: {
        Row: {
          id: string;
          village_id: string;
          property_name: string;
          accommodation_type: AccommodationType;
          max_guest_capacity: number | null;
          meal_support_available: boolean;
          dietary_capabilities: string[];
          accessibility_notes: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      mark_visit_completed: {
        Args: { p_booking_id: string; p_actor_user_id: string; p_note?: string | null };
        Returns: undefined;
      };
      confirm_visit_completion: {
        Args: { p_booking_id: string; p_actor_user_id: string };
        Returns: undefined;
      };
      open_visit_dispute: {
        Args: { p_booking_id: string; p_actor_user_id: string; p_reason: string };
        Returns: undefined;
      };
      confirm_booking_price: {
        Args: {
          p_booking_id: string;
          p_actor_user_id: string;
          p_total_inr: number;
          p_farmer_allocation_inr: number;
          p_note?: string | null;
        };
        Returns: number;
      };
      assert_village_capacity_configured: {
        Args: { p_village_id: string };
        Returns: undefined;
      };
      configure_village_capacity: {
        Args: { p_village_id: string; p_capacity: number | null; p_reason: string };
        Returns: number | null;
      };
      set_village_verification: {
        Args: {
          p_village_id: string;
          p_status: Database["public"]["Enums"]["verification_status"];
          p_note: string | null;
        };
        Returns: undefined;
      };
      has_role: {
        Args: { required_role: AppRole };
        Returns: boolean;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_super_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_booking_tourist: {
        Args: { p_booking_id: string };
        Returns: boolean;
      };
      is_booking_farmer: {
        Args: { p_booking_id: string };
        Returns: boolean;
      };
      is_booking_mitra: {
        Args: { p_booking_id: string };
        Returns: boolean;
      };
      booking_status_is_reachable: {
        Args: { p_from: BookingStatus; p_to: BookingStatus };
        Returns: boolean;
      };
      release_expired_capacity_holds: {
        Args: { p_village_id?: string | null };
        Returns: number;
      };
      village_capacity_snapshot: {
        Args: {
          p_village_id: string;
          p_from: string;
          p_to: string;
          p_farmer_id?: string | null;
        };
        Returns: {
          hold_date: string;
          capacity: number | null;
          held: number;
          remaining: number | null;
          is_blocked: boolean;
        }[];
      };
      // public.reserve_booking_capacity() is deliberately absent: EXECUTE is
      // revoked from PUBLIC and it is called only by the booking insert guard.
    };
    Enums: {
      payment_order_status: "created" | "pending" | "paid" | "failed" | "expired" | "cancelled";
      settlement_milestone: "advance" | "final";
      settlement_ledger_status: "eligible" | "queued" | "processing" | "paid" | "failed" | "reversed" | "on_hold";
      tourist_payment_mode: "full_after_approval" | "milestones";

      app_role: AppRole;
      account_status: AccountStatus;
      verification_status: VerificationStatus;
      preferred_language: SupportedLocale;
      accommodation_type: AccommodationType;
      audit_severity: AuditSeverity;
      experience_category: ExperienceCategory;
      booking_status: BookingStatus;
      assignment_status: AssignmentStatus;
      payment_milestone_stage: PaymentMilestoneStage;
      transaction_status: TransactionStatus;
      settlement_status: SettlementStatus;
      grievance_status: GrievanceStatus;
      notification_channel: NotificationChannel;
      knowledge_permission_level: KnowledgePermissionLevel;
      consent_agreement_type: ConsentAgreementType;
    };
  };
}
