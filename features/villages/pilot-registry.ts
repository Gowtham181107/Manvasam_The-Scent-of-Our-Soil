import type { Village } from "@/types/domain";

/**
 * Documented preliminary pilot village baseline derived from the MANVASAM proposal.
 * Used as an explicit, non-fabricated fallback only when Supabase database connectivity
 * or migrations are not yet provisioned. Never represents verified capacities or prices.
 */
export const PRELIMINARY_PILOT_VILLAGES: readonly Village[] = [
  {
    id: "pilot-klr-01",
    villageCode: "TN-KLR-01",
    slug: "kalrayan-hills",
    nameEn: "Kalrayan Hills",
    nameTa: "கல்வராயன் மலை",
    nameHi: "कलरायन पहाड़ियाँ",
    district: "Kallakurichi / Salem Border",
    state: "Tamil Nadu",
    regionClassification: "Eastern Ghats Hill Agro-Ecology",
    latitude: 11.8333,
    longitude: 78.6667,
    taglineEn: "Living Indigenous Agricultural Knowledge Hub",
    taglineTa: "வாழும் பூர்வீக வேளாண் அறிவு மையம்",
    taglineHi: "जीवंत स्वदेशी कृषि ज्ञान केंद्र",
    heritageSummaryEn:
      "Preliminary pilot cluster in the Eastern Ghats recognised for indigenous hill farming systems, community seed stewardship, and forest-edge ecological stewardship.",
    heritageSummaryTa:
      "கிழக்குத் தொடர்ச்சி மலையில் பூர்வீக மலை வேளாண்மை, விதைப் பாதுகாப்பு மற்றும் வனச் சூழலியல் அறிவைப் பாதுகாக்கும் முன்னோடித் தொகுப்பு.",
    heritageSummaryHi:
      "पूर्वी घाट में स्वदेशी पहाड़ी कृषि प्रणाली, सामुदायिक बीज संरक्षण और वन-समीप पारिस्थितिकी के लिए प्रसिद्ध प्रारंभिक पायलट क्षेत्र।",
    agriculturalUniquenessEn:
      "Slope-adapted rainfed cultivation, community seed exchange traditions, and biodiverse hill-forest agro-ecosystems awaiting formal baseline field cataloguing.",
    traditionalCrops: [
      "Hill millets (pending crop inventory)",
      "Indigenous upland pulses (pending verification)",
      "Forest-edge botanical crops (pending verification)",
    ],
    traditionalCrafts: [
      "Traditional bamboo & reed utility craft (pending artisan verification)",
      "Indigenous culinary heritage (pending verification)",
    ],
    supportedLanguages: ["ta", "en"],
    visitorGuidelines: [
      "Obtain explicit host and community consent prior to photography or recording of agricultural knowledge.",
      "Follow Mitra-guided trails and respect sacred groves and forest boundary regulations.",
    ],
    sustainabilityRestrictions: [
      "Zero single-use plastics within hill settlements and farm plots.",
      "Strict cap on group sizes to be enforced once daily carrying capacity is field-verified.",
    ],
    dailyVisitorCapacity: null,
    seasonalAvailabilityNote:
      "Pending seasonal monsoon and harvest window confirmation by Field Administrator.",
    isPilot: true,
    isPublished: true,
    verificationStatus: "pending_verification",
    readinessNotes:
      "Preliminary pilot record. Daily visitor capacity, verified hosts, Mitra roster, and experience pricing remain pending field readiness assessment.",
    verifiedAt: null,
  },
  {
    id: "pilot-sth-01",
    villageCode: "TN-STH-01",
    slug: "sitheri-hills",
    nameEn: "Sitheri Hills",
    nameTa: "சித்தேரி மலை",
    nameHi: "सिथेरी पहाड़ियाँ",
    district: "Dharmapuri",
    state: "Tamil Nadu",
    regionClassification: "Eastern Ghats Millet & Forest Corridor",
    latitude: 11.9012,
    longitude: 78.5145,
    taglineEn: "Millet Heritage and Forest-Living Experience",
    taglineTa: "சிறுதானிய பாரம்பரியம் மற்றும் வன-வாழ்வியல் அனுபவம்",
    taglineHi: "मिलेट विरासत और वन-जीवन अनुभव",
    heritageSummaryEn:
      "Preliminary pilot settlement highlighting minor millet biodiversity, traditional grain processing, and harmonious forest-living customs.",
    heritageSummaryTa:
      "சிறுதானியப் பல்லுயிர், பாரம்பரிய தானியப் பதப்படுத்துதல் மற்றும் வனத்துடன் இணைந்த வாழ்வியலை வெளிப்படுத்தும் முன்னோடி கிராமம்.",
    heritageSummaryHi:
      "लघु श्रीअन्न (मिलेट) जैव-विविधता, पारंपरिक अनाज प्रसंस्करण और वन-सहजीवन परंपराओं को दर्शाने वाला प्रारंभिक पायलट क्षेत्र।",
    agriculturalUniquenessEn:
      "Rainfed small-millet landscapes, traditional stone-milling practices, and seasonal forest-fringe foraging traditions documented only with community consent.",
    traditionalCrops: [
      "Minor millets (Thinai, Samai, Varagu — pending local cultivar verification)",
      "Traditional oilseeds & legumes (pending verification)",
    ],
    traditionalCrafts: [
      "Traditional grain-storage & basketry practices (pending verification)",
      "Heritage millet culinary workshops (pending verification)",
    ],
    supportedLanguages: ["ta", "en"],
    visitorGuidelines: [
      "Respect quiet hours in forest-fringe hamlets and never enter non-designated forest zones.",
      "Do not collect seeds or botanical specimens without formal host permission and documentation protocol.",
    ],
    sustainabilityRestrictions: [
      "Carrying capacity and vehicle movement restrictions pending Dharmapuri field assessment.",
      "Sensitive ecological knowledge remains community-restricted unless explicitly cleared.",
    ],
    dailyVisitorCapacity: null,
    seasonalAvailabilityNote:
      "Pending millet sowing/harvest calendar verification with participating farmer custodians.",
    isPilot: true,
    isPublished: true,
    verificationStatus: "pending_verification",
    readinessNotes:
      "Preliminary pilot record. Capacities, homestay inspections, and Mitra assignments are pending verification.",
    verifiedAt: null,
  },
  {
    id: "pilot-rgn-01",
    villageCode: "TN-RGN-01",
    slug: "raghunathapuram",
    nameEn: "Raghunathapuram",
    nameTa: "ரகுநாதபுரம்",
    nameHi: "रघुनाथपुरम",
    district: "Tamil Nadu (District block pending final pilot mapping)",
    state: "Tamil Nadu",
    regionClassification: "Traditional Paddy & Wetland Heritage Cluster",
    latitude: null,
    longitude: null,
    taglineEn: "Heritage Rice Conservation Village",
    taglineTa: "பாரம்பரிய நெல் பாதுகாப்பு கிராமம்",
    taglineHi: "विरासत धान संरक्षण गाँव",
    heritageSummaryEn:
      "Preliminary pilot village focused on conserving indigenous Tamil Nadu paddy landraces, traditional water-sharing knowledge, and seed-saving communities.",
    heritageSummaryTa:
      "தமிழ்நாட்டின் பாரம்பரிய நெல் ரகங்கள், நீர் மேலாண்மை அறிவு மற்றும் விதை சேமிப்பு சமூகத்தைப் பாதுகாக்கும் முன்னோடி கிராமம்.",
    heritageSummaryHi:
      "तमिलनाडु की देसी धान किस्मों, पारंपरिक जल-प्रबंधन और सामुदायिक बीज संरक्षण पर केंद्रित प्रारंभिक पायलट गाँव।",
    agriculturalUniquenessEn:
      "Living conservation of traditional rice varieties, organic soil fertility stewardship, and wetland-linked agricultural calendars awaiting verified plot onboarding.",
    traditionalCrops: [
      "Heritage Tamil Nadu rice landraces (pending certified seed registry)",
      "Wetland-rotation pulses (pending verification)",
    ],
    traditionalCrafts: [
      "Traditional seed-banking & paddy-straw crafts (pending verification)",
      "Heritage rice culinary sessions (pending verification)",
    ],
    supportedLanguages: ["ta", "en"],
    visitorGuidelines: [
      "Observe bund-walking and paddy-field etiquette guided by the host farmer.",
      "Respect community water channels and seasonal transplanting schedules.",
    ],
    sustainabilityRestrictions: [
      "Exact GPS boundaries, daily capacity, and accommodation partnerships remain pending field verification.",
      "No commercial seed transfer or unconsented replication of farmer practices.",
    ],
    dailyVisitorCapacity: null,
    seasonalAvailabilityNote:
      "Pending Samba / Kuruvai cropping calendar confirmation by village hosts.",
    isPilot: true,
    isPublished: true,
    verificationStatus: "pending_verification",
    readinessNotes:
      "Preliminary pilot record. Exact district block coordinates, verified host list, and daily visitor cap are pending Field Administrator review.",
    verifiedAt: null,
  },
];
