import type { ImageryKey } from "@/lib/media/imagery";
import type { SupportedLocale } from "@/types/i18n";

/**
 * Each pilot village reads with its own accent and its own knowledge threads,
 * inside one maintainable template.
 *
 * These threads are the topics the village's archive is *expected* to cover —
 * they are not published knowledge. Nothing here asserts a verified practice,
 * a custodian name, a price or a date: the archive page and the consent-gated
 * entries remain the only place where verified content appears.
 */

export interface KnowledgeThread {
  label: Record<SupportedLocale, string>;
}

export interface VillageIdentity {
  accent: "emerald" | "gold" | "terracotta";
  /** Short editorial framing shown under the village name. */
  emphasis: Record<SupportedLocale, string>;
  threads: KnowledgeThread[];
  imagery: { detail: [ImageryKey, ImageryKey] };
}

export const VILLAGE_IDENTITY: Record<string, VillageIdentity> = {
  "kalrayan-hills": {
    accent: "emerald",
    emphasis: {
      en: "Indigenous hill farming, community seed stewardship and forest-edge ecology.",
      ta: "பூர்வீக மலை வேளாண்மை, சமூக விதைப் பாதுகாப்பு மற்றும் வன ஓரச் சூழலியல்.",
      hi: "स्वदेशी पहाड़ी कृषि, सामुदायिक बीज संरक्षण और वन-किनारे की पारिस्थितिकी।",
    },
    threads: [
      {
        label: {
          en: "Indigenous hill farming",
          ta: "பூர்வீக மலை வேளாண்மை",
          hi: "स्वदेशी पहाड़ी खेती",
        },
      },
      {
        label: {
          en: "Community seed stewardship",
          ta: "சமூக விதைப் பாதுகாப்பு",
          hi: "सामुदायिक बीज संरक्षण",
        },
      },
      {
        label: {
          en: "Forest-edge ecology",
          ta: "வன ஓரச் சூழலியல்",
          hi: "वन-किनारे की पारिस्थितिकी",
        },
      },
    ],
    imagery: { detail: ["milletField", "honeyBees"] },
  },
  "sitheri-hills": {
    accent: "gold",
    emphasis: {
      en: "Minor millets, traditional grain processing and forest-living custom.",
      ta: "சிறுதானியங்கள், பாரம்பரிய தானியப் பதப்படுத்துதல் மற்றும் வன வாழ்வியல்.",
      hi: "लघु मिलेट, पारंपरिक अनाज प्रसंस्करण और वन-जीवन परंपरा।",
    },
    threads: [
      {
        label: {
          en: "Minor millet biodiversity",
          ta: "சிறுதானியப் பல்லுயிர்",
          hi: "लघु मिलेट जैव-विविधता",
        },
      },
      {
        label: {
          en: "Traditional grain processing",
          ta: "பாரம்பரிய தானியப் பதப்படுத்துதல்",
          hi: "पारंपरिक अनाज प्रसंस्करण",
        },
      },
      {
        label: {
          en: "Forest-living customs",
          ta: "வன வாழ்வியல் மரபுகள்",
          hi: "वन-जीवन की परंपराएँ",
        },
      },
    ],
    imagery: { detail: ["sitheriForest", "honeyBees"] },
  },
  raghunathapuram: {
    accent: "terracotta",
    emphasis: {
      en: "Heritage rice conservation, the Poongkar crop cycle, and Ariyaan diversity.",
      ta: "பாரம்பரிய நெல் பாதுகாப்பு, பூங்கர் பயிர்ச்சுழற்சி மற்றும் அரியான் பன்முகத்தன்மை.",
      hi: "विरासत धान संरक्षण, पूंगकर फ़सल चक्र और अरियान विविधता।",
    },
    threads: [
      {
        label: {
          en: "Heritage rice landraces",
          ta: "பாரம்பரிய நெல் ரகங்கள்",
          hi: "विरासत धान किस्में",
        },
      },
      {
        label: {
          en: "Poongkar crop-cycle learning",
          ta: "பூங்கர் பயிர்ச்சுழற்சிக் கற்றல்",
          hi: "पूंगकर फ़सल-चक्र शिक्षण",
        },
      },
      {
        label: {
          en: "Ariyaan diversity interpretation",
          ta: "அரியான் பன்முகத்தன்மை விளக்கம்",
          hi: "अरियान विविधता व्याख्या",
        },
      },
    ],
    imagery: { detail: ["paddySunrise", "kolam"] },
  },
};

export function identityForVillage(slug: string): VillageIdentity {
  return VILLAGE_IDENTITY[slug] ?? VILLAGE_IDENTITY["kalrayan-hills"];
}

/** Accent classes kept in one place so the three villages stay consistent. */
export const ACCENT_STYLES: Record<
  VillageIdentity["accent"],
  { rule: string; chip: string; wash: string }
> = {
  emerald: {
    rule: "bg-emerald-moss",
    chip: "border-emerald-moss/40 bg-forest-tint text-emerald-canopy",
    wash: "bg-forest-tint",
  },
  gold: {
    rule: "bg-gold",
    chip: "border-gold/50 bg-gold-soft text-gold-deep",
    wash: "bg-gold-soft/50",
  },
  terracotta: {
    rule: "bg-terracotta",
    chip: "border-terracotta/40 bg-terracotta-tint text-terracotta-ink",
    wash: "bg-terracotta-tint/60",
  },
};
