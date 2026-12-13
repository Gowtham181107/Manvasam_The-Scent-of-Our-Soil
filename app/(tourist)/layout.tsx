import type { ReactNode } from "react";
import { connection } from "next/server";
import { AppChrome } from "@/components/shared/AppChrome";
import { getCurrentUserContext } from "@/lib/rbac/guards";

/**
 * Every portal renders per-session content. Resolving the session here — after
 * connection() — keeps the clock read out of any prerender pass.
 */
export default async function TouristLayout({ children }: { children: ReactNode }) {
  await connection();
  const ctx = await getCurrentUserContext();
  return <AppChrome user={ctx?.profile ?? null}>{children}</AppChrome>;
}
