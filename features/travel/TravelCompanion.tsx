
"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Compass,
  Sparkles,
  Loader2,
} from "lucide-react";
import type { SupportedLocale } from "@/types/i18n";

type Interest =
  | "agriculture"
  | "food"
  | "crafts"
  | "nature"
  | "heritage"
  | "learning";

type Itinerary = {
  title: string;
  overview: string;
  budgetNote: string;
  days: Array<{
    day: number;
    theme: string;
    stops: Array<{
      name: string;
      kind: string;
      catalogueId: string;
      reason: string;
      priceNote: string;
    }>;
  }>;
  importantNotes: string[];
  limitations: string[];
};

const copy = {
  en: {
    eyebrow: "MANVASAM · AI TRAVEL COMPANION",
    title: "A journey shaped by the land.",
    intro:
      "Tell us what matters to you. Your plan is grounded in MANVASAM's verified rural catalogue—not made-up listings.",
    budget: "Total budget (₹)",
    days: "Days",
    travellers: "Travellers",
    date: "Start date",
    interests: "What would you love to explore?",
    notes: "Anything else? (optional)",
    placeholder: "Speak or type your preferences...",
    plan: "Create my journey",
    planning: "Building your journey…",
    voice: "Speak your trip request",
    stop: "Stop listening",
    speak: "Read plan aloud",
    mute: "Stop speaking",
    error: "Something went wrong. Please try again.",
    voiceError: "Could not recognize your speech. Please try again or type your request.",
    noVoice:
      "Speech recognition is not available in this browser. You can still type your request.",
    verified: "Catalogue-grounded plan",
    price: "Important information",
    note:
      "Planning suggestion only. It does not reserve availability or create a booking.",
    tags: [
      "Agriculture",
      "Local food",
      "Crafts",
      "Nature",
      "Heritage",
      "Learning",
    ],
    output: "Your journey",
    empty: "Your itinerary will appear here.",
    language: "Response language",
    dayLabel: "Day",
  },

  ta: {
    eyebrow: "மண்வாசம் · AI பயணத் துணை",
    title: "மண்ணின் மணம் சொல்லும் பயணம்.",
    intro:
      "உங்களுக்கு விருப்பமானவற்றைச் சொல்லுங்கள். சரிபார்க்கப்பட்ட மண்வாசம் பட்டியல்களை மட்டுமே திட்டமிட பயன்படுத்துவோம்.",
    budget: "மொத்த செலவு (₹)",
    days: "நாட்கள்",
    travellers: "பயணிகள்",
    date: "தொடக்க தேதி",
    interests: "எதை அனுபவிக்க விரும்புகிறீர்கள்?",
    notes: "கூடுதல் விருப்பம் (விருப்பத்தேர்வு)",
    placeholder: "உங்கள் விருப்பங்களைப் பேசவும் அல்லது எழுதவும்…",
    plan: "என் பயணத்தைத் திட்டமிடு",
    planning: "பயணத்தைத் திட்டமிடுகிறது…",
    voice: "பயணத்தைப் பேசுங்கள்",
    stop: "கேட்பதை நிறுத்து",
    speak: "திட்டத்தை ஒலிக்கச் செய்",
    mute: "ஒலியை நிறுத்து",
    error: "பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.",
    voiceError: "உங்கள் குரலைப் புரிந்துகொள்ள முடியவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது தட்டச்சு செய்யவும்.",
    noVoice:
      "இந்த உலாவியில் குரல் உள்ளீடு இல்லை. நீங்கள் தட்டச்சு செய்யலாம்.",
    verified: "சரிபார்க்கப்பட்ட பட்டியலை அடிப்படையாகக் கொண்ட திட்டம்",
    price: "முக்கிய தகவல்கள்",
    note:
      "இது திட்டமிடும் பரிந்துரை மட்டுமே. முன்பதிவு அல்லது இருப்பு உறுதி செய்யப்படவில்லை.",
    tags: [
      "விவசாயம்",
      "உணவு",
      "கைவினை",
      "இயற்கை",
      "பாரம்பரியம்",
      "கற்றல்",
    ],
    output: "உங்கள் பயணம்",
    empty: "உங்கள் பயணத் திட்டம் இங்கே தோன்றும்.",
    language: "பதில் மொழி",
    dayLabel: "நாள்",
  },

  hi: {
    eyebrow: "MANVASAM · AI यात्रा सहायक",
    title: "मिट्टी से जुड़ी एक यात्रा।",
    intro:
      "अपनी पसंद बताएं। योजना केवल MANVASAM की सत्यापित ग्रामीण सूची पर आधारित होगी।",
    budget: "कुल बजट (₹)",
    days: "दिन",
    travellers: "यात्री",
    date: "शुरू होने की तारीख",
    interests: "आप क्या अनुभव करना चाहेंगे?",
    notes: "अन्य जानकारी (वैकल्पिक)",
    placeholder: "अपनी पसंद बोलें या लिखें...",
    plan: "मेरी यात्रा बनाएं",
    planning: "यात्रा बनाई जा रही है…",
    voice: "अपनी यात्रा बोलें",
    stop: "सुनना बंद करें",
    speak: "योजना सुनें",
    mute: "आवाज़ बंद करें",
    error: "कुछ गलत हुआ। कृपया फिर कोशिश करें।",
    voiceError: "आपकी आवाज़ समझ नहीं आई। फिर कोशिश करें या टाइप करें।",
    noVoice:
      "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। आप टाइप कर सकते हैं।",
    verified: "सत्यापित सूची पर आधारित योजना",
    price: "महत्वपूर्ण जानकारी",
    note:
      "यह केवल योजना का सुझाव है। इससे बुकिंग या उपलब्धता की पुष्टि नहीं होती।",
    tags: [
      "कृषि",
      "स्थानीय भोजन",
      "शिल्प",
      "प्रकृति",
      "विरासत",
      "सीखना",
    ],
    output: "आपकी यात्रा",
    empty: "आपकी यात्रा योजना यहां दिखाई देगी।",
    language: "उत्तर की भाषा",
    dayLabel: "दिन",
  },
} as const;

const interestKeys: Interest[] = [
  "agriculture",
  "food",
  "crafts",
  "nature",
  "heritage",
  "learning",
];

const locales: Record<SupportedLocale, string> = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>;
      }) => void)
    | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

export function TravelCompanion() {
  // English is the default. Users can switch to Tamil or Hindi.
  const [locale, setLocale] = useState<SupportedLocale>("en");

  const t = copy[locale];

  const [budget, setBudget] = useState(5000);
  const [days, setDays] = useState(2);
  const [travellers, setTravellers] = useState(2);
  const [date, setDate] = useState("");

  const [interests, setInterests] = useState<Interest[]>([
    "agriculture",
    "food",
  ]);

  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [itinerary, setItinerary] = useState<Itinerary | null>(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const speechRef = useRef<SpeechRecognitionLike | null>(null);

  // Stop browser speech services when the component is removed.
  useEffect(() => {
    return () => {
      speechRef.current?.stop();

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function changeLocale(nextLocale: SupportedLocale) {
    if (nextLocale === locale) return;

    // Stop any speech using the old language.
    speechRef.current?.stop();
    speechRef.current = null;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setListening(false);
    setSpeaking(false);

    // Avoid showing an old-language itinerary under a new language.
    setItinerary(null);
    setError("");
    setLocale(nextLocale);
  }

  function toggleInterest(value: Interest) {
    setInterests((old) =>
      old.includes(value)
        ? old.filter((item) => item !== value)
        : [...old, value]
    );
  }

  function startVoice() {
    const speechWindow = window as SpeechWindow;

    const Speech =
      speechWindow.SpeechRecognition ??
      speechWindow.webkitSpeechRecognition;

    if (!Speech) {
      setError(t.noVoice);
      return;
    }

    try {
      const recognition = new Speech();

      speechRef.current = recognition;

      // Recognition follows the selected language.
      recognition.lang = locales[locale];
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = (event) => {
        const spoken = Array.from(event.results)
          .map((result) => result[0]?.transcript ?? "")
          .join(" ")
          .trim();

        if (spoken) {
          setNotes((old) =>
            [old.trim(), spoken].filter(Boolean).join(" ")
          );
        }
      };

      recognition.onerror = (event) => {
        setListening(false);

        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {
          setError(t.voiceError);
        } else {
          setError(t.voiceError);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      setError("");
      setListening(true);

      recognition.start();
    } catch {
      setListening(false);
      setError(t.voiceError);
    }
  }

  function stopVoice() {
    speechRef.current?.stop();
    setListening(false);
  }

  function speakPlan() {
    if (!itinerary || !("speechSynthesis" in window)) {
      setError(t.noVoice);
      return;
    }

    window.speechSynthesis.cancel();

    const speechText = [
      itinerary.title,
      itinerary.overview,
      ...itinerary.days.map((day) =>
        [
          `${t.dayLabel} ${day.day}`,
          day.theme,
          ...day.stops.map((stop) =>
            [
              stop.name,
              stop.reason,
              stop.priceNote,
            ].join(". ")
          ),
        ].join(". ")
      ),
      itinerary.budgetNote,
      ...itinerary.importantNotes,
      ...itinerary.limitations,
    ]
      .filter(Boolean)
      .join(". ");

    const utterance = new SpeechSynthesisUtterance(speechText);

    // Speech output follows the selected language.
    utterance.lang = locales[locale];

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setSpeaking(false);
  }

  async function createPlan() {
    if (budget < 500 || days < 1 || days > 7 || travellers < 1 || travellers > 12) {
      setError(t.error);
      return;
    }

    setLoading(true);
    setError("");
    setItinerary(null);

    try {
      const response = await fetch("/api/travel-companion", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          budgetInr: budget,
          days,
          travellers,
          startDate: date || undefined,
          interests,
          language: locale,
          notes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || t.error);
      }

      if (!data.itinerary) {
        throw new Error(t.error);
      }

      setItinerary(data.itinerary);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.error
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[80vh] bg-ivory-warm text-forest-ink">
      <section className="bg-emerald-deep text-ivory-warm">
        <div className="editorial-shell py-14 md:py-20">
          <p className="font-mono text-[10px] tracking-[.2em] text-gold-bright">
            {t.eyebrow}
          </p>

          <h1 className="mt-5 max-w-3xl font-serif text-4xl leading-tight md:text-6xl">
            {t.title}
          </h1>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-ivory-warm/75">
            {t.intro}
          </p>
        </div>
      </section>

      <div className="editorial-shell grid gap-10 py-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="space-y-6">
          {/* Language selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-emerald-moss">
              {t.language}
            </span>

            <select
              value={locale}
              onChange={(event) =>
                changeLocale(event.target.value as SupportedLocale)
              }
              className="min-h-10 border border-forest-ink/20 bg-transparent px-3 text-sm"
              aria-label={t.language}
            >
              <option value="en">English</option>
              <option value="ta">தமிழ்</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>

          {/* Travel preferences */}
          <div className="grid grid-cols-2 gap-4">
            <label className="text-sm">
              {t.budget}
              <input
                type="number"
                min={500}
                max={500000}
                value={budget}
                onChange={(event) =>
                  setBudget(Number(event.target.value))
                }
                className="mt-2 min-h-11 w-full border border-forest-ink/20 bg-white px-3"
              />
            </label>

            <label className="text-sm">
              {t.days}
              <input
                type="number"
                min={1}
                max={7}
                value={days}
                onChange={(event) =>
                  setDays(Number(event.target.value))
                }
                className="mt-2 min-h-11 w-full border border-forest-ink/20 bg-white px-3"
              />
            </label>

            <label className="text-sm">
              {t.travellers}
              <input
                type="number"
                min={1}
                max={12}
                value={travellers}
                onChange={(event) =>
                  setTravellers(Number(event.target.value))
                }
                className="mt-2 min-h-11 w-full border border-forest-ink/20 bg-white px-3"
              />
            </label>

            <label className="text-sm">
              {t.date}
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-2 min-h-11 w-full border border-forest-ink/20 bg-white px-3"
              />
            </label>
          </div>

          {/* Interests */}
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">
              {t.interests}
            </legend>

            <div className="flex flex-wrap gap-2">
              {interestKeys.map((key, index) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => toggleInterest(key)}
                  aria-pressed={interests.includes(key)}
                  className={`min-h-10 border px-3 text-sm ${
                    interests.includes(key)
                      ? "border-emerald-deep bg-emerald-deep text-white"
                      : "border-forest-ink/20 bg-white"
                  }`}
                >
                  {t.tags[index]}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Notes */}
          <label className="block text-sm">
            {t.notes}

            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={4}
              maxLength={500}
              placeholder={t.placeholder}
              className="mt-2 w-full border border-forest-ink/20 bg-white p-3"
            />
          </label>

          {/* Voice and planning buttons */}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={listening ? stopVoice : startVoice}
              className="inline-flex min-h-11 items-center gap-2 border border-emerald-deep px-4 text-sm font-semibold"
            >
              {listening ? (
                <MicOff size={17} />
              ) : (
                <Mic size={17} />
              )}

              {listening ? t.stop : t.voice}
            </button>

            <button
              type="button"
              onClick={createPlan}
              disabled={loading}
              className="inline-flex min-h-11 items-center gap-2 bg-terracotta-deep px-5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={17} />
              ) : (
                <Sparkles size={17} />
              )}

              {loading ? t.planning : t.plan}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="border-l-2 border-terracotta-deep bg-white p-3 text-sm"
            >
              {error}
            </p>
          )}
        </section>

        {/* Generated itinerary */}
        <section className="min-h-96 border-t border-forest-ink/15 pt-6 lg:border-l lg:border-t-0 lg:pl-8">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-xs tracking-widest text-emerald-moss">
              {t.output}
            </p>

            {itinerary && (
              <button
                type="button"
                onClick={speaking ? stopSpeaking : speakPlan}
                className="inline-flex min-h-9 items-center gap-2 border border-forest-ink/20 px-3 text-xs"
              >
                {speaking ? (
                  <VolumeX size={16} />
                ) : (
                  <Volume2 size={16} />
                )}

                {speaking ? t.mute : t.speak}
              </button>
            )}
          </div>

          {!itinerary ? (
            <div className="mt-8 flex min-h-64 flex-col items-center justify-center text-center text-forest-ink/50">
              <Compass size={34} />

              <p className="mt-4 text-sm">
                {t.empty}
              </p>
            </div>
          ) : (
            <article className="mt-6 space-y-6">
              <div>
                <p className="font-mono text-[10px] tracking-widest text-emerald-moss">
                  {t.verified}
                </p>

                <h2 className="mt-2 font-serif text-3xl">
                  {itinerary.title}
                </h2>

                <p className="mt-3 text-sm leading-7">
                  {itinerary.overview}
                </p>

                <p className="mt-3 text-sm font-semibold">
                  {itinerary.budgetNote}
                </p>
              </div>

              {itinerary.days.map((day) => (
                <section
                  key={day.day}
                  className="border-t border-forest-ink/15 pt-4"
                >
                  <h3 className="font-serif text-xl">
                    {t.dayLabel} {day.day} · {day.theme}
                  </h3>

                  <ol className="mt-3 space-y-4">
                    {day.stops.map((stop, index) => (
                      <li
                        key={`${stop.catalogueId}-${index}`}
                        className="border-l-2 border-gold pl-4"
                      >
                        <p className="font-semibold">
                          {stop.name}
                        </p>

                        <p className="mt-1 text-sm leading-6">
                          {stop.reason}
                        </p>

                        <p className="mt-1 text-xs text-emerald-moss">
                          {stop.priceNote}
                        </p>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}

              {itinerary.importantNotes?.length > 0 && (
                <div>
                  <h3 className="font-semibold">
                    {t.price}
                  </h3>

                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                    {itinerary.importantNotes.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {itinerary.limitations?.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-sm text-terracotta-deep">
                  {itinerary.limitations.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              )}

              <p className="border-t border-forest-ink/15 pt-4 text-xs leading-5 text-forest-ink/60">
                {t.note}
              </p>
            </article>
          )}
        </section>
      </div>
    </main>
  );
}
