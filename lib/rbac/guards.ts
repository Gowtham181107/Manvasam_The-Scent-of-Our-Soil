import "server-only";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AppRole, UserProfile } from "@/types/domain";
import { getDefaultPortalForRole } from "./roles";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: UserProfile;
  activeRoles: AppRole[];
}

export async function getCurrentUserContext(): Promise<AuthenticatedContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const [{ data: profileRow }, { data: roleRows }] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role_code, is_active")
      .eq("user_id", user.id)
      .eq("is_active", true),
  ]);

  if (!profileRow) {
    return null;
  }

  const activeRoles = (roleRows ?? []).map((r) => r.role_code);

  const profile: UserProfile = {
    id: profileRow.id,
    email: profileRow.email,
    fullName: profileRow.full_name,
    phoneCountryCode: profileRow.phone_country_code,
    phoneNumber: profileRow.phone_number,
    preferredLanguage: profileRow.preferred_language,
    primaryRole: profileRow.primary_role,
    activeRoles,
    accountStatus: profileRow.account_status,
    consentAcceptedAt: profileRow.consent_accepted_at,
    privacyNoticeVersion: profileRow.privacy_notice_version,
    createdAt: profileRow.created_at,
    updatedAt: profileRow.updated_at,
  };

  return {
    userId: user.id,
    email: user.email ?? profileRow.email,
    profile,
    activeRoles,
  };
}

export async function requireAuthenticatedContext(
  redirectTo = "/"
): Promise<AuthenticatedContext> {
  const context = await getCurrentUserContext();
  if (!context) {
    redirect(`/login?redirectTo=${encodeURIComponent(redirectTo)}&reason=auth_required`);
  }
  return context;
}

export async function requirePortalRole(
  allowedRoles: readonly AppRole[],
  currentPath: string
): Promise<AuthenticatedContext> {
  const context = await requireAuthenticatedContext(currentPath);

  if (context.profile.accountStatus === "pending_approval") {
    return context;
  }

  if (context.profile.accountStatus !== "active") {
    redirect(`/login?reason=account_inactive`);
  }

  const authorized = context.activeRoles.some((role) =>
    allowedRoles.includes(role)
  );

  if (!authorized) {
    const fallbackPortal = getDefaultPortalForRole(context.profile.primaryRole);
    redirect(`${fallbackPortal}?notice=unauthorized_portal`);
  }

  return context;
}
