import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { signOutAction } from "@/features/auth/actions";
import { getCurrentUserContext } from "@/lib/rbac/guards";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

async function AuthenticatedNavbar() {
  // The header renders per session. Reading the session must happen at request
  // time, never during prerender, or the shell freezes a stale identity.
  await connection();
  const ctx = await getCurrentUserContext();
  return <Navbar user={ctx?.profile ?? null} signOutAction={signOutAction} />;
}

export function AppChrome({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Suspense fallback={<Navbar user={null} />}>
        <AuthenticatedNavbar />
      </Suspense>
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
    </div>
  );
}
