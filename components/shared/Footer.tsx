"use client";

import { useTranslation } from "@/hooks/useTranslation";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="mt-auto border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-3 lg:col-span-2">
          <BrandLogo />
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {t.footer.mission}
          </p>
          <p className="text-xs font-medium text-terracotta-deep">
            {t.footer.governanceNote}
          </p>
        </div>
        <div className="flex flex-col justify-end text-xs text-muted-foreground lg:items-end">
          <p className="font-semibold text-foreground">{t.brand.phaseBadge}</p>
          <p className="mt-1">{t.footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
