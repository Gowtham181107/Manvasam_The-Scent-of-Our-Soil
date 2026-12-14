"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

export interface PortalNavItem {
  href: string;
  label: string;
}

/**
 * Portal sub-navigation, drawn as editorial tabs: a hairline rail with the active
 * section marked by a rule and by aria-current, not by colour alone.
 */
export function PortalNav({ items }: { items: PortalNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Portal sections"
      className="mb-8 -mx-1 overflow-x-auto border-b border-outline/25"
    >
      <ul className="flex min-w-max items-stretch gap-1 px-1">
        {items.map((item) => {
          const isRootPortal =
            item.href === "/farmer" || item.href === "/mitra" || item.href === "/admin";
          const isActive =
            pathname === item.href ||
            (!isRootPortal && pathname.startsWith(`${item.href}/`));

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 items-center whitespace-nowrap px-3 text-[13px] font-medium transition-colors",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-2 -bottom-px h-[2px] origin-left transition-transform duration-200",
                    isActive ? "scale-x-100 bg-terracotta-deep" : "scale-x-0 bg-transparent"
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** The farmer / host portal navigation, wired to the active dictionary. */
export function FarmerNav() {
  const { t } = useTranslation();
  const copy = t.farmer.nav;

  return (
    <PortalNav
      items={[
        { href: "/farmer", label: copy.dashboard },
        { href: "/farmer/requests", label: copy.requests },
        { href: "/farmer/knowledge", label: copy.knowledge },
        { href: "/farmer/experiences", label: copy.experiences },
        { href: "/farmer/availability", label: copy.availability },
        { href: "/farmer/earnings", label: copy.earnings },
      ]}
    />
  );
}

/** The administration portal navigation, in one place instead of five pages. */
export function AdminNav() {
  const { t } = useTranslation();

  return (
    <PortalNav
      items={[
        { href: "/admin", label: t.admin.nav.dashboard },
        { href: "/admin/verifications", label: t.admin.nav.verifications },
        { href: "/admin/bookings", label: t.admin.nav.bookings },
        { href: "/admin/mitras", label: t.admin.nav.mitras },
        { href: "/admin/grievances", label: t.admin.nav.grievances },
        { href: "/admin/payments", label: t.admin.payments.title },
        { href: "/admin/impact", label: t.admin.impact.title },
      ]}
    />
  );
}

/** The Mitra workspace navigation. */
export function MitraNav() {
  const { t } = useTranslation();

  return (
    <PortalNav
      items={[
        { href: "/mitra", label: t.mitra.nav.dashboard },
        { href: "/mitra/assignments", label: t.mitra.nav.assignments },
      ]}
    />
  );
}
