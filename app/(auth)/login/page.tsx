import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/AuthForms";
import { AuthShell } from "@/components/shared/AuthShell";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { isSupabaseConfigured } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/security/redirect";

export const metadata: Metadata = { title: "Sign in" };

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; reason?: string }>;
}) {
  const resolved = await searchParams;
  const configured = isSupabaseConfigured();
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const safeRedirectTo = resolved.redirectTo
    ? sanitizeRedirectPath(resolved.redirectTo, "/")
    : undefined;

  return (
    <AuthShell
      eyebrow={t.nav.signIn}
      title={t.auth.loginTitle}
      lead={t.auth.loginSubtitle}
    >
      <LoginForm
        redirectTo={safeRedirectTo}
        reason={resolved.reason}
        supabaseConfigured={configured}
      />
    </AuthShell>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; reason?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="editorial-shell flex flex-1 items-center justify-center py-20 text-[13px] text-muted-foreground">
          Loading sign-in…
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
