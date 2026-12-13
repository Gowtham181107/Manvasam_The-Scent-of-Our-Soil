import type { SupportedLocale } from "@/types/i18n";

/**
 * Photographic register for MANVASAM.
 *
 * Every photograph is a real, documentary image of Tamil Nadu sourced from
 * Wikimedia Commons under a licence that permits reuse with attribution. None of
 * these images depicts a MANVASAM host, visitor or verified property: the caption
 * and credit travel with each frame so a photograph is never mistaken for a
 * product claim or a verification signal.
 *
 * The files live in `public/images/` as WebP at the sizes recorded here, so the
 * browser can reserve layout space and no optimiser is required at runtime.
 */

export interface ImageryCredit {
  author: string;
  licence: string;
  source: string;
}

export interface Imagery {
  src: string;
  width: number;
  height: number;
  alt: Record<SupportedLocale, string>;
  credit: ImageryCredit;
}

export const IMAGERY = {
  heroKalrayan: {
    src: "/images/hero-kalrayan.webp",
    width: 2400,
    height: 1589,
    alt: {
      en: "Layered blue-green hill ridges of the Kalrayan Hills at dusk, seen from a viewpoint above the forest canopy.",
      ta: "கல்வராயன் மலைத்தொடரின் அடுக்கடுக்கான பச்சை-நீல மலைகள், வனத்திற்கு மேலிருந்து மாலை நேரத்தில்.",
      hi: "शाम के समय वन छत्र से ऊपर से दिखती कलरायन पहाड़ियों की नीली-हरी परतदार श्रेणियाँ।",
    },
    credit: {
      author: "Manoj M Shenoy",
      licence: "CC BY-SA 4.0",
      source: "https://commons.wikimedia.org/wiki/File:Kalrayan_Hills.jpg",
    },
  },
  kalrayanRidge: {
    src: "/images/pilot-kalrayan.webp",
    width: 1400,
    height: 1050,
    alt: {
      en: "A view of the Kalvarayan hills from Arasampattu, with scrub forest in the foreground.",
      ta: "அரசம்பட்டு பகுதியிலிருந்து கல்வராயன் மலைகளின் காட்சி.",
      hi: "अरासमपट्टू से कलवरायन पहाड़ियों का दृश्य।",
    },
    credit: {
      author: "Thamizhpparithi Maari",
      licence: "CC BY-SA 4.0",
      source:
        "https://commons.wikimedia.org/wiki/File:View_of_Kalvarayan_Hills_from_Arasampattu.jpg",
    },
  },
  sitheriHills: {
    src: "/images/pilot-sitheri.webp",
    width: 984,
    height: 510,
    alt: {
      en: "The Sitheri Hills range in Dharmapuri district, photographed from a roadside vantage.",
      ta: "தர்மபுரி மாவட்டத்தின் சித்தேரி மலைத்தொடர்.",
      hi: "धर्मपुरी ज़िले में सिथेरी पहाड़ियों की श्रेणी।",
    },
    credit: {
      author: "Vinoth88",
      licence: "CC BY-SA 3.0",
      source: "https://commons.wikimedia.org/wiki/File:View_of_Sitheri_Hills.jpg",
    },
  },
  sitheriForest: {
    src: "/images/sitheri-forest.webp",
    width: 1400,
    height: 1050,
    alt: {
      en: "A Terminalia arjuna tree in leaf on the Sitheri hills, Dharmapuri.",
      ta: "சித்தேரி மலையில் இலைத்தழைத்த மருத மரம்.",
      hi: "सिथेरी पहाड़ियों पर पत्तों से भरा अर्जुन वृक्ष।",
    },
    credit: {
      author: "Yercaud-elango",
      licence: "CC BY-SA 4.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Terminalia_arjuna-2-sitheri_hill-dharmapuri-India.jpg",
    },
  },
  paddyKaripatti: {
    src: "/images/paddy-karipatti.webp",
    width: 1400,
    height: 1050,
    alt: {
      en: "A flooded paddy field beside a village in Karipatti, Tamil Nadu.",
      ta: "கரிப்பட்டி கிராமத்தை ஒட்டிய நெல் வயல்.",
      hi: "करीपट्टी गाँव के पास धान का खेत।",
    },
    credit: {
      author: "Vinu717",
      licence: "CC BY-SA 4.0",
      source: "https://commons.wikimedia.org/wiki/File:Paddy_field_in_Karipatti_Village.jpg",
    },
  },
  paddySunrise: {
    src: "/images/paddy-sunrise.webp",
    width: 1920,
    height: 1440,
    alt: {
      en: "Sunrise over the paddy fields of a village in Perambalur district, Tamil Nadu.",
      ta: "பெரம்பலூர் மாவட்டக் கிராமத்தில் நெல் வயல்களின் மேல் உதயம்.",
      hi: "पेराम्बलूर ज़िले के एक गाँव के धान खेतों पर सूर्योदय।",
    },
    credit: {
      author: "Aravind Sivaraj",
      licence: "CC BY-SA 3.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Sunrise_as_seen_near_the_paddy_fields_at_a_village_in_Perambalur_District.jpg",
    },
  },
  milletField: {
    src: "/images/millet-field.webp",
    width: 1400,
    height: 1050,
    alt: {
      en: "A finger millet field with coconut palms and farm buildings behind it.",
      ta: "தென்னை மரங்களைக் கொண்ட சிறுதானிய (கேழ்வரகு) வயல்.",
      hi: "नारियल के पेड़ों के साथ रागी (मिलेट) का खेत।",
    },
    credit: {
      author: "Superbmust",
      licence: "CC BY-SA 3.0",
      source: "https://commons.wikimedia.org/wiki/File:Finger_millet_field.jpg",
    },
  },
  honeyBees: {
    src: "/images/honey-bees.webp",
    width: 1400,
    height: 1049,
    alt: {
      en: "Giant rock honey bees clustered on a comb.",
      ta: "பாறைத் தேனீக்கள் தேன்கூட்டில் கூடியுள்ள காட்சி.",
      hi: "चट्टानी मधुमक्खियाँ छत्ते पर झुंड में।",
    },
    credit: {
      author: "Mike Prince",
      licence: "CC BY 2.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Giant_Honey_Bees_Rock_Bees_(43821129001).jpg",
    },
  },
  farmerPortrait: {
    src: "/images/farmer-portrait.webp",
    width: 1400,
    height: 933,
    alt: {
      en: "A farmer standing in a field at dawn under a heavy monsoon sky.",
      ta: "பருவமழை வானத்தின் கீழ் வயலில் நிற்கும் விவசாயி.",
      hi: "मानसूनी आकाश के नीचे खेत में खड़ा एक किसान।",
    },
    credit: {
      author: "Ramkumar Radhakrishnan",
      licence: "CC0",
      source: "https://commons.wikimedia.org/wiki/File:Farmer_(202116649).jpeg",
    },
  },
  kolam: {
    src: "/images/kolam.webp",
    width: 1400,
    height: 1050,
    alt: {
      en: "A kolam drawn in rice flour at a doorway in Attur, Salem district.",
      ta: "சேலம் மாவட்டம் ஆத்தூரில் வாசலில் இடப்பட்ட கோலம்.",
      hi: "सेलम ज़िले के आट्टूर में द्वार पर बना कोलम।",
    },
    credit: {
      author: "தகவலுழவன்",
      licence: "CC BY-SA 3.0",
      source:
        "https://commons.wikimedia.org/wiki/File:Kolam-Attur_town-2012-Salem-Tamil_Nadu-6.JPG",
    },
  },
  templeGopuram: {
    src: "/images/temple-gopuram.webp",
    width: 1000,
    height: 669,
    alt: {
      en: "A village temple gopuram reflected in temple tank water.",
      ta: "கோயில் குளத்தில் பிரதிபலிக்கும் கிராமக் கோயில் கோபுரம்.",
      hi: "मंदिर के तालाब में प्रतिबिंबित गाँव का गोपुरम।",
    },
    credit: {
      author: "Sundaram Perumal",
      licence: "CC BY-SA 4.0",
      source: "https://commons.wikimedia.org/wiki/File:Reflection_of_temple_gopuram.jpg",
    },
  },
  handloom: {
    src: "/images/handloom.webp",
    width: 1400,
    height: 1050,
    alt: {
      en: "A silk handloom in Salem district, Tamil Nadu.",
      ta: "சேலம் மாவட்டத்தில் பட்டு கைத்தறி.",
      hi: "सेलम ज़िले में रेशम का हथकरघा।",
    },
    credit: {
      author: "Selvaganesh17",
      licence: "CC BY-SA 3.0",
      source: "https://commons.wikimedia.org/wiki/File:Silk_Handloom_Salem_TN_-_3.jpg",
    },
  },
} as const satisfies Record<string, Imagery>;

export type ImageryKey = keyof typeof IMAGERY;

/** The image chosen for each pilot village, by slug. */
export const VILLAGE_IMAGERY: Record<string, ImageryKey> = {
  "kalrayan-hills": "kalrayanRidge",
  "sitheri-hills": "sitheriHills",
  raghunathapuram: "paddyKaripatti",
};

export function imageryForVillage(slug: string): Imagery {
  return IMAGERY[VILLAGE_IMAGERY[slug] ?? "paddyKaripatti"];
}
