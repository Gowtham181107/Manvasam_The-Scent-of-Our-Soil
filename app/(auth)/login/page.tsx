import { Suspense } from "react";
import { LoginForm } from "@/features/auth/AuthForms";
import { isSupabaseConfigured } from "@/lib/env";
import { sanitizeRedirectPath } from "@/lib/security/redirect";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; reason?: string }>;
}) {
  const resolved = await searchParams;
  const configured = isSupabaseConfigured();
  const safeRedirectTo = resolved.redirectTo
    ? sanitizeRedirectPath(resolved.redirectTo, "/")
    : undefined;

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-14">
      <LoginForm
        redirectTo={safeRedirectTo}
        reason={resolved.reason}
        supabaseConfigured={configured}
      />
    </main>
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
        <div className="flex flex-1 items-center justify-center px-4 py-14 text-sm text-muted-foreground">
          Loading sign-in…
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
