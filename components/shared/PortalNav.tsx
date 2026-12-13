"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/hooks/useTranslation";

export interface PortalNavItem {
  href: string;
  label: string;
}

/** Shared sub-navigation for a portal. Marks the active route with aria-current. */
export function PortalNav({ items }: { items: PortalNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Portal sections"
      className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3"
    >
      {items.map((item) => {
        const isActive =
          pathname === item.href ||
          (item.href !== "/farmer" && pathname.startsWith(`${item.href}/`));

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              isActive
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
