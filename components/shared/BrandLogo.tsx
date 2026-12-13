"use client";

import Link from "next/link";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import { SeedGlyph } from "./HeritageMotifs";

/**
 * The MANVASAM wordmark.
 *
 * `tone="dark"` is the evergreen shell used across the site; `tone="light"` is
 * for ivory spreads such as the footer's editorial column.
 */
export function BrandLogo({
  compact = false,
  tone = "dark",
  className,
}: {
  compact?: boolean;
  tone?: "dark" | "light";
  className?: string;
}) {
  const { t } = useTranslation();
  const dark = tone === "dark";

  return (
    <Link
      href="/"
      aria-label={`${t.brand.name} — ${t.brand.meaning}`}
      className={cn("group inline-flex items-center gap-3", className)}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border transition-colors duration-200",
          dark
            ? "border-gold/60 bg-emerald-canopy text-gold-bright group-hover:border-gold group-hover:text-gold-soft"
            : "border-emerald-canopy/30 bg-emerald-canopy text-gold-bright"
        )}
      >
        <SeedGlyph className="h-5 w-5" />
      </span>

      <span className="flex min-w-0 flex-col">
        <span className="flex items-baseline gap-2.5">
          <span
            className={cn(
              "text-[13px] leading-4 font-semibold tracking-[0.24em] uppercase",
              dark ? "text-ivory-warm" : "text-forest-ink"
            )}
          >
            {t.brand.name}
          </span>
          <span
            className={cn(
              "text-[12px] leading-4",
              dark ? "text-ivory-warm/70" : "text-forest-muted"
            )}
          >
            {t.brand.tamilName}
          </span>
        </span>
        {!compact ? (
          <span
            className={cn(
              "mt-0.5 truncate text-[10px] leading-3 tracking-[0.14em] uppercase",
              dark ? "text-gold/80" : "text-terracotta-deep"
            )}
          >
            {t.brand.meaning}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
