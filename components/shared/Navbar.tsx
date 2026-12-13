"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/hooks/useTranslation";
import type { UserProfile } from "@/types/domain";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { buttonVariants } from "@/components/ui/button";

function DesktopNavLinks() {
  const { t } = useTranslation();
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/#villages", label: t.nav.villages },
    { href: "/mitra", label: t.nav.mitraPortal },
    { href: "/farmer", label: t.nav.farmerPortal },
    { href: "/admin", label: t.nav.adminPortal },
    { href: "/notifications", label: t.notifications.title },
  ];

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {navLinks.map((item) => {
        const active =
          item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href.replace("/#", "/"));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-forest-tint text-forest"
                : "text-muted-foreground hover:bg-surface hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function StaticNavLinksFallback() {
  const { t } = useTranslation();
  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/#villages", label: t.nav.villages },
    { href: "/mitra", label: t.nav.mitraPortal },
    { href: "/farmer", label: t.nav.farmerPortal },
    { href: "/admin", label: t.nav.adminPortal },
    { href: "/notifications", label: t.notifications.title },
  ];

  return (
    <nav className="hidden items-center gap-1 md:flex">
      {navLinks.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface hover:text-foreground"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function Navbar({
  user,
  signOutAction,
}: {
  user?: UserProfile | null;
  signOutAction?: () => Promise<void>;
}) {
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <BrandLogo compact />

        <Suspense fallback={<StaticNavLinksFallback />}>
          <DesktopNavLinks />
        </Suspense>

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher />
          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-medium text-muted-foreground lg:inline">
                {user.fullName}
              </span>
              {signOutAction ? (
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    {t.nav.signOut}
                  </button>
                </form>
              ) : null}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/register"
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
