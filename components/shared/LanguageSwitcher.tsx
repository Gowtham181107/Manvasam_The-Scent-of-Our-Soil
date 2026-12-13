"use client";

import { Globe } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import {
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "@/types/i18n";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, isUpdating, t } = useTranslation();

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-surface-elevated p-1",
        className
      )}
      aria-label={t.nav.languageLabel}
    >
      <Globe className="ml-2 h-3.5 w-3.5 text-muted-foreground" />
      {SUPPORTED_LOCALES.map((code: SupportedLocale) => {
        const meta = LOCALE_METADATA[code];
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            disabled={isUpdating}
            onClick={() => setLocale(code)}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
              active
                ? "bg-forest text-white"
                : "text-muted-foreground hover:bg-surface hover:text-foreground"
            )}
          >
            {meta.nativeName}
          </button>
        );
      })}
    </div>
  );
}
