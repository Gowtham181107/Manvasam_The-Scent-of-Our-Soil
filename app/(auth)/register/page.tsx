import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/AuthForms";
import { AuthShell } from "@/components/shared/AuthShell";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage() {
  const configured = isSupabaseConfigured();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  return (
    <AuthShell
      eyebrow={t.nav.register}
      title={t.auth.registerTitle}
      lead={t.auth.registerSubtitle}
    >
      <RegisterForm supabaseConfigured={configured} />
    </AuthShell>
  );
}
