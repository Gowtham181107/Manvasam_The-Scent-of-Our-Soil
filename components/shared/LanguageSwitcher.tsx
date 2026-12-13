"use client";

import { Globe } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import {
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "@/types/i18n";
import { cn } from "@/lib/utils";

/**
 * English | தமிழ் | हिन्दी. The choice is persisted in a cookie and, for a signed
 * in account, on the profile — both handled by the locale provider.
 */
export function LanguageSwitcher({
  className,
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const { locale, setLocale, isUpdating, t } = useTranslation();
  const dark = tone === "dark";

  return (
    <div
      role="group"
      aria-label={t.nav.languageLabel}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border p-0.5",
        dark
          ? "border-ivory-warm/25 bg-emerald-deep/70"
          : "border-border bg-surface-elevated",
        className
      )}
    >
      <Globe
        aria-hidden="true"
        className={cn(
          "ml-1.5 h-3.5 w-3.5",
          dark ? "text-ivory-warm/60" : "text-muted-foreground"
        )}
      />
      {SUPPORTED_LOCALES.map((code: SupportedLocale) => {
        const meta = LOCALE_METADATA[code];
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            lang={meta.intlTag}
            disabled={isUpdating}
            aria-pressed={active}
            onClick={() => setLocale(code)}
            className={cn(
              "min-h-8 rounded-full px-2.5 text-[12px] leading-5 font-medium transition-colors duration-200 disabled:opacity-60",
              active
                ? dark
                  ? "bg-emerald-moss text-ivory-warm"
                  : "bg-forest text-ivory-warm"
                : dark
                  ? "text-ivory-warm/75 hover:text-ivory-warm"
                  : "text-muted-foreground hover:text-foreground"
            )}
          >
            {meta.nativeName}
          </button>
        );
      })}
    </div>
  );
}
