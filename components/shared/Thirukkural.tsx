"use client";

import { useTranslation } from "@/hooks/useTranslation";

/**
 * The opening hero: the Madurai Meenakshi temple-family illustration and
 * Thirukkural 1032.
 *
 * Kural 1032 (உழவு) exactly as written — seven words, four on the first line and
 * three on the second, the classical split. The first line is ivory, the second
 * gold. The meaning follows the reader's chosen language.
 *
 * Display only: no data, no action, no state. The illustration is decorative
 * beside the verse, so it is aria-hidden and carries no caption.
 */

const LINE_ONE = ["சுழன்றும்", "ஏர்ப்பின்னது", "உலகம்", "அதனால்"];
const LINE_TWO = ["உழந்தும்", "உழவே", "தலை."];

const MEANING: Record<"en" | "ta" | "hi", { label: string; body: string }> = {
  en: {
    label: "English",
    body: "Though the world pursues many occupations, it ultimately depends on the farmer's plough. Therefore, agriculture remains the foremost of all professions.",
  },
  ta: {
    label: "தமிழ்",
    body: "உலகம் பல தொழில்களைத் தொடர்ந்தாலும், இறுதியில் அது விவசாயியின் கலப்பையையே சார்ந்துள்ளது. எனவே, விவசாயமே அனைத்துத் தொழில்களிலும் முதன்மையானதாகத் திகழ்கிறது.",
  },
  hi: {
    label: "हिन्दी",
    body: "हालाँकि दुनिया कई तरह के व्यापारों की ओर मुड़ती है, लेकिन यह हल पर निर्भर है; इसलिए, मेहनत कितनी भी कठिन क्यों न हो, खेती सबसे प्रमुख है।",
  },
};

export function ThirukkuralHero() {
  const { locale } = useTranslation();
  const meaning = MEANING[locale as "en" | "ta" | "hi"] ?? MEANING.en;

  return (
    <section
      aria-labelledby="kural-title"
      className="on-dark relative isolate overflow-hidden bg-emerald-deep text-ivory-warm"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="canopy-aura absolute inset-0" />
        <div className="canopy-mist animate-mist absolute -inset-x-1/4 bottom-0 h-2/3" />
        <div className="canopy-shaft animate-shaft absolute -top-32 right-[10%] h-[150%] w-28 rotate-12 sm:w-40" />
      </div>

      <div className="editorial-shell relative grid min-h-[calc(100svh-3.5rem)] items-center gap-10 py-12 md:py-16 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <figure className="card-surface p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size frame, explicit dimensions, no optimiser needed */}
            <img
              src="/images/thirukkural-temple-family.webp"
              alt=""
              aria-hidden="true"
              width={1400}
              height={933}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="aspect-[3/2] w-full rounded-[2px] object-cover"
            />
          </figure>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <p className="font-label text-gold/80">திருக்குறள் · 1032 · உழவு</p>

          <div id="kural-title" className="mt-5">
            <p className="flex flex-wrap gap-x-[0.3em] font-serif text-[1.55rem] leading-[1.55] font-semibold text-ivory-warm sm:text-[2.1rem] lg:text-[2.6rem] lg:leading-[1.45]">
              {LINE_ONE.map((word) => (
                <span key={word}>{word}</span>
              ))}
            </p>
            <p className="mt-2 flex flex-wrap gap-x-[0.3em] pl-[1.15em] font-serif text-[1.55rem] leading-[1.55] font-semibold text-gold-bright sm:text-[2.1rem] lg:text-[2.6rem] lg:leading-[1.45]">
              {LINE_TWO.map((word) => (
                <span key={word}>{word}</span>
              ))}
            </p>
          </div>

          <div className="mt-7 max-w-[54ch] border-t border-ivory-warm/18 pt-5">
            <p className="font-label text-ivory-warm/50">{meaning.label}</p>
            <p className="mt-2 text-[13px] leading-6 text-ivory-warm/80 sm:text-[14px] sm:leading-7">
              {meaning.body}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
