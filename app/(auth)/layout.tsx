import type { ReactNode } from "react";
import { connection } from "next/server";
import { AppChrome } from "@/components/shared/AppChrome";
import { getCurrentUserContext } from "@/lib/rbac/guards";

/** Sign-in and registration share the public chrome, but still show a session. */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  await connection();
  const ctx = await getCurrentUserContext();
  return <AppChrome user={ctx?.profile ?? null}>{children}</AppChrome>;
}
