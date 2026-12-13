"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getDefaultPortalForRole } from "@/lib/rbac/roles";
import { sanitizeRedirectPath } from "@/lib/security/redirect";
import type { AppRole } from "@/types/domain";
import { registerSchema, signInSchema } from "./schemas";

export interface AuthActionState {
  error?: string;
  successMessage?: string;
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    redirectTo: formData.get("redirectTo")?.toString(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error:
        "Supabase environment variables are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Authentication failed." };
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("primary_role")
    .eq("id", data.user.id)
    .maybeSingle();

  const role: AppRole = profile?.primary_role ?? "tourist";
  const target = sanitizeRedirectPath(
    parsed.data.redirectTo,
    getDefaultPortalForRole(role)
  );

  redirect(target);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    phoneCountryCode: formData.get("phoneCountryCode") || "+91",
    phoneNumber: formData.get("phoneNumber") || "",
    intendedRole: formData.get("intendedRole") || "tourist",
    preferredLanguage: formData.get("preferredLanguage") || "en",
    consentAccepted: formData.get("consentAccepted"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid registration details." };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error:
        "Supabase environment variables are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
        phone_country_code: parsed.data.phoneCountryCode,
        phone_number: parsed.data.phoneNumber || null,
        intended_role: parsed.data.intendedRole,
        preferred_language: parsed.data.preferredLanguage,
        consent_accepted_at: new Date().toISOString(),
        privacy_notice_version: "2026-phase1-v1",
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    redirect(getDefaultPortalForRole(parsed.data.intendedRole as AppRole));
  }

  return {
    successMessage:
      parsed.data.intendedRole === "tourist"
        ? "Account created. Please verify your email if confirmation is enabled, then sign in."
        : "Registration submitted. Your account enters pending verification until reviewed by an authorised Field Administrator.",
  };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  redirect("/");
}
