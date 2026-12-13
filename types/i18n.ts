export const SUPPORTED_LOCALES = ["en", "ta", "hi"] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = "en";

export const LOCALE_COOKIE_NAME = "manvasam_locale";

export interface LocaleInfo {
  code: SupportedLocale;
  nativeName: string;
  englishName: string;
  intlTag: string;
}

export const LOCALE_METADATA: Record<SupportedLocale, LocaleInfo> = {
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    intlTag: "en-IN",
  },
  ta: {
    code: "ta",
    nativeName: "தமிழ்",
    englishName: "Tamil",
    intlTag: "ta-IN",
  },
  hi: {
    code: "hi",
    nativeName: "हिन्दी",
    englishName: "Hindi",
    intlTag: "hi-IN",
  },
};

export function isSupportedLocale(value: string | undefined | null): value is SupportedLocale {
  return Boolean(value && (SUPPORTED_LOCALES as readonly string[]).includes(value));
}
