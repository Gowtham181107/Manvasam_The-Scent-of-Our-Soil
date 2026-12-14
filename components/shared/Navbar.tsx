"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { UserProfile } from "@/types/domain";
import { cn } from "@/lib/utils";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";

interface NavItem {
  href: string;
  label: string;
}

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function PrimaryLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-[2px] px-3 py-2 text-[13px] font-medium transition-colors duration-200",
              active
                ? "text-gold-bright"
                : "text-ivory-warm/80 hover:text-ivory-warm"
            )}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-x-3 -bottom-1 h-[1.5px] origin-left bg-gold-bright transition-transform duration-300",
                active ? "scale-x-100" : "scale-x-0"
              )}
            />
          </Link>
        );
      })}
    </nav>
  );
}

function StaticLinks({ items }: { items: NavItem[] }) {
  return (
    <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="rounded-[2px] px-3 py-2 text-[13px] font-medium text-ivory-warm/80 transition-colors hover:text-ivory-warm"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * The shared evergreen shell.
 *
 * Desktop carries the four public destinations; the role portals sit behind a
 * native `<details>` disclosure so the bar stays calm. Mobile gets one drawer
 * with full-height touch targets and the same information hierarchy.
 */
export function Navbar({
  user,
  signOutAction,
}: {
  user?: UserProfile | null;
  signOutAction?: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const primary: NavItem[] = [
    { href: "/", label: t.nav.home },
    { href: "/villages", label: t.nav.villages },
    { href: "/experiences", label: t.nav.experiences },
    { href: "/knowledge", label: t.nav.knowledge },
    { href: "/travel-planner", label: "AI Travel" },
  ];

  const portals: NavItem[] = [
    { href: "/mitra", label: t.nav.mitraPortal },
    { href: "/farmer", label: t.nav.farmerPortal },
    { href: "/admin", label: t.nav.adminPortal },
    ...(user
      ? [
          { href: "/bookings", label: t.tourist.nav.bookings },
          { href: "/notifications", label: t.notifications.title },
        ]
      : []),
  ];

  return (
    <header className="on-dark chrome-hairline sticky top-0 z-50 border-b border-ivory-warm/12 bg-emerald-deep/96 text-ivory-warm backdrop-blur-md">
      <div className="editorial-shell flex items-center justify-between gap-4 py-3">
        <BrandLogo compact />

        <Suspense fallback={<StaticLinks items={primary} />}>
          <PrimaryLinks items={primary} />
        </Suspense>

        <div className="flex items-center gap-2">
          <details className="group relative hidden lg:block">
            <summary className="flex min-h-9 cursor-pointer list-none items-center gap-1.5 rounded-[2px] px-3 py-2 text-[13px] font-medium text-ivory-warm/80 transition-colors hover:text-ivory-warm [&::-webkit-details-marker]:hidden">
              {t.nav.portals}
              <span
                aria-hidden="true"
                className="text-[9px] transition-transform duration-200 group-open:rotate-180"
              >
                ▾
              </span>
            </summary>
            <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-[2px] border border-ivory-warm/15 bg-emerald-canopy p-1.5 shadow-xl">
              {portals.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={cn(
                    "block min-h-10 rounded-[2px] px-3 py-2 text-[13px] transition-colors",
                    isActive(pathname, item.href)
                      ? "bg-emerald-moss text-ivory-warm"
                      : "text-ivory-warm/80 hover:bg-emerald-moss/60 hover:text-ivory-warm"
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <p className="mt-1 border-t border-ivory-warm/10 px-3 py-2 text-[10px] leading-4 text-ivory-warm/45">
                {t.status.rbacEnforced}
              </p>
            </div>
          </details>

          <LanguageSwitcher tone="dark" className="hidden md:inline-flex" />

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden max-w-32 truncate text-[12px] text-ivory-warm/70 xl:inline">
                {user.fullName}
              </span>
              {signOutAction ? (
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="min-h-9 rounded-[2px] border border-ivory-warm/25 px-3 text-[12px] font-medium text-ivory-warm transition-colors hover:border-ivory-warm/50 hover:bg-ivory-warm/10"
                  >
                    {t.nav.signOut}
                  </button>
                </form>
              ) : null}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className="min-h-9 rounded-[2px] px-3 py-2 text-[13px] font-medium text-ivory-warm transition-colors hover:text-gold-bright"
              >
                {t.nav.signIn}
              </Link>
              <Link
                href="/register"
                className="min-h-9 rounded-[2px] bg-terracotta-deep px-4 py-2 text-[13px] font-semibold text-ivory-cream ring-1 ring-gold-bright/25 ring-inset transition-colors hover:bg-terracotta"
              >
                {t.nav.register}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="manvasam-mobile-nav"
            aria-label={open ? t.nav.closeMenu : t.nav.menu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] border border-ivory-warm/25 text-ivory-warm transition-colors hover:bg-ivory-warm/10 lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <div
        id="manvasam-mobile-nav"
        hidden={!open}
        className="border-t border-ivory-warm/12 bg-emerald-deep lg:hidden"
      >
        <div className="editorial-shell py-4">
          <nav aria-label="Mobile" className="flex flex-col">
            {[...primary, ...portals].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(pathname, item.href) ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center justify-between border-b border-ivory-warm/10 text-[15px] transition-colors",
                  isActive(pathname, item.href)
                    ? "text-gold-bright"
                    : "text-ivory-warm/85 hover:text-ivory-warm"
                )}
              >
                {item.label}
                <span aria-hidden="true" className="text-ivory-warm/30">
                  →
                </span>
              </Link>
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <LanguageSwitcher tone="dark" />
            {user ? (
              signOutAction ? (
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="min-h-10 rounded-[2px] border border-ivory-warm/25 px-4 text-[13px] font-medium text-ivory-warm"
                  >
                    {t.nav.signOut}
                  </button>
                </form>
              ) : null
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="min-h-10 rounded-[2px] border border-ivory-warm/25 px-4 py-2 text-[13px] font-medium text-ivory-warm"
                >
                  {t.nav.signIn}
                </Link>
                <Link
                  href="/register"
                  className="min-h-10 rounded-[2px] bg-terracotta-deep px-4 py-2 text-[13px] font-semibold text-ivory-cream"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
