import { enDictionary, type TranslationDictionary } from "@/translations/en";
import { taDictionary } from "@/translations/ta";
import { hiDictionary } from "@/translations/hi";
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  type SupportedLocale,
} from "@/types/i18n";

const DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  en: enDictionary,
  ta: taDictionary,
  hi: hiDictionary,
};

export function resolveLocale(input?: string | null): SupportedLocale {
  return isSupportedLocale(input) ? input : DEFAULT_LOCALE;
}

export function getDictionary(locale?: string | null): TranslationDictionary {
  return DICTIONARIES[resolveLocale(locale)];
}
