import { LOCALE_METADATA, type SupportedLocale } from "@/types/i18n";

export function formatLocalizedDate(
  value: string | Date,
  locale: SupportedLocale,
  options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  }
): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat(LOCALE_METADATA[locale].intlTag, options).format(date);
}

export function formatLocalizedNumber(
  value: number,
  locale: SupportedLocale
): string {
  return new Intl.NumberFormat(LOCALE_METADATA[locale].intlTag).format(value);
}

export function formatLocalizedCurrencyINR(
  value: number,
  locale: SupportedLocale
): string {
  return new Intl.NumberFormat(LOCALE_METADATA[locale].intlTag, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}
