"use client";

/**
 * The Thirukkural band.
 *
 * Kural 1032 (உழவு) exactly as written — seven words, four on the first line and
 * three on the second, the classical split — beside a documentary frame of the
 * Madurai Meenakshi tower, with the meaning in English and Hindi.
 *
 * Display only: no data, no action, no state. The photograph is decorative
 * behind the verse, so it is aria-hidden and carries no caption.
 */

const LINE_ONE = ["சுழன்றும்", "ஏர்ப்பின்னது", "உலகம்", "அதனால்"];
const LINE_TWO = ["உழந்தும்", "உழவே", "தலை."];

const MEANING = {
  en: "Though the world pursues many occupations, it ultimately depends on the farmer's plough. Therefore, agriculture remains the foremost of all professions.",
  hi: "हालाँकि दुनिया कई तरह के व्यापारों की ओर मुड़ती है, लेकिन यह हल पर निर्भर है; इसलिए, मेहनत कितनी भी कठिन क्यों न हो, खेती सबसे प्रमुख है।",
};

export function ThirukkuralBand() {
  return (
    <section
      aria-labelledby="kural-title"
      className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="canopy-aura absolute inset-0" />
        <div className="canopy-mist animate-mist absolute -inset-x-1/4 bottom-0 h-2/3" />
      </div>

      <div className="editorial-shell relative grid items-center gap-10 py-14 md:py-20 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-5">
          <figure className="card-surface p-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- fixed-size decorative frame, explicit dimensions, no optimiser needed */}
            <img
              src="/images/thirukkural-meenakshi.webp"
              alt=""
              aria-hidden="true"
              width={1400}
              height={917}
              loading="lazy"
              decoding="async"
              className="aspect-[4/3] w-full rounded-[2px] object-cover"
            />
          </figure>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <p className="font-label text-gold/80">திருக்குறள் · 1032 · உழவு</p>

          <div id="kural-title" className="mt-5">
            <p className="flex flex-wrap gap-x-[0.3em] font-serif text-[1.5rem] leading-[1.6] font-semibold text-ivory-warm sm:text-[1.95rem] lg:text-[2.3rem]">
              {LINE_ONE.map((word) => (
                <span key={word}>{word}</span>
              ))}
            </p>
            <p className="mt-1 flex flex-wrap gap-x-[0.3em] pl-[1.15em] font-serif text-[1.5rem] leading-[1.6] font-semibold text-gold-bright sm:text-[1.95rem] lg:text-[2.3rem]">
              {LINE_TWO.map((word) => (
                <span key={word}>{word}</span>
              ))}
            </p>
          </div>

          <div className="mt-7 grid gap-5 border-t border-ivory-warm/18 pt-5 sm:grid-cols-2">
            <div>
              <p className="font-label text-ivory-warm/50">English</p>
              <p className="mt-1.5 text-[13px] leading-6 text-ivory-warm/80">
                {MEANING.en}
              </p>
            </div>
            <div>
              <p className="font-label text-ivory-warm/50">हिन्दी</p>
              <p className="mt-1.5 text-[13px] leading-6 text-ivory-warm/80">
                {MEANING.hi}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
