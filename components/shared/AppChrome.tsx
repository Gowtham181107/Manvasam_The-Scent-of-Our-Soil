import type { ReactNode } from "react";
import { signOutAction } from "@/features/auth/actions";
import type { UserProfile } from "@/types/domain";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

/**
 * The shell takes the resolved session as a prop instead of fetching it.
 *
 * Reading the session here would put a Supabase client inside the chrome, and
 * that client reads the clock when it checks token expiry — which Next rejects
 * during prerender. The layout already awaits connection() and resolves the
 * user, so the chrome stays a pure presentational component.
 */
export function AppChrome({
  user,
  children,
}: {
  user: UserProfile | null;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[2px] focus:bg-ivory-cream focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-forest-ink"
      >
        Skip to content
      </a>
      <Navbar user={user} signOutAction={signOutAction} />
      <div id="main-content" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {children}
      </div>
      <Footer />
    </div>
  );
}
