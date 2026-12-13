"use client";

import Link from "next/link";
import { Sprout } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();

  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-3 focus-visible:outline-none"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-forest text-gold-soft shadow-xs transition-transform group-hover:scale-105">
        <Sprout className="h-5 w-5" />
      </span>
      <span className="flex flex-col">
        <span className="flex items-baseline gap-2">
          <span className="font-serif text-lg font-bold tracking-wide text-forest">
            {t.brand.name}
          </span>
          <span className="text-xs font-semibold text-terracotta">
            {t.brand.tamilName}
          </span>
        </span>
        {!compact && (
          <span className="text-[11px] font-medium tracking-wide text-muted-foreground">
            {t.brand.meaning} · {t.brand.tagline}
          </span>
        )}
      </span>
    </Link>
  );
}
