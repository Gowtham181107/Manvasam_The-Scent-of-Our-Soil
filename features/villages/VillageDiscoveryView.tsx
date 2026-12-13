"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass, Database, MapPin } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Village } from "@/types/domain";
import { Alert } from "@/components/ui/alert";
import { VerificationBadge, MarkerBadge } from "@/components/shared/StatusBadge";
import { BackgroundPhoto } from "@/components/shared/EditorialImage";
import { Eyebrow, IndexMark, Ledger, Metric } from "@/components/shared/Editorial";
import { Reveal } from "@/components/motion/Reveal";
import { ContourWatermark, RidgeDivider } from "@/components/shared/HeritageMotifs";
import { imageryForVillage } from "@/lib/media/imagery";
import type { SupportedLocale } from "@/types/i18n";

export interface VillageChapter {
  village: Village;
  counts: { experiences: number; stays: number; food: number; knowledge: number };
  hasCircuit: boolean;
}

function pick(
  locale: SupportedLocale,
  en: string,
  ta: string | null,
  hi: string | null
): string {
  return (locale === "ta" ? ta : locale === "hi" ? hi : en) ?? en;
}

/**
 * Pilot village discovery.
 *
 * Three villages read as three chapters rather than a card grid: each keeps its
 * own photograph, its own verification state, and its own honest count of what
 * has actually been verified. Nothing is presented as bookable before the
 * database says it is.
 */
export function VillageDiscoveryView({
  chapters,
  dataSource,
  dataNote,
}: {
  chapters: VillageChapter[];
  dataSource: "supabase" | "preliminary_baseline";
  dataNote?: string;
}) {
  const { t, locale } = useTranslation();

  const totals = chapters.reduce(
    (accumulator, chapter) => ({
      experiences: accumulator.experiences + chapter.counts.experiences,
      stays: accumulator.stays + chapter.counts.stays,
      food: accumulator.food + chapter.counts.food,
      knowledge: accumulator.knowledge + chapter.counts.knowledge,
    }),
    { experiences: 0, stays: 0, food: 0, knowledge: 0 }
  );

  return (
    <main className="flex-1">
      {/* ========================= HEADER ========================= */}
      <section className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm">
        <ContourWatermark className="pointer-events-none absolute -right-20 -top-24 h-[460px] w-[460px] text-gold/15" />
        <div className="editorial-shell relative pb-12 pt-12 md:pb-16 md:pt-16">
          <Eyebrow tone="ivory">{t.explore.villagesEyebrow}</Eyebrow>
          <h1 className="animate-editorial-in mt-4 max-w-[24ch] font-serif text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] sm:text-[3rem] lg:text-[3.5rem]">
            {t.explore.villagesTitle}
          </h1>
          <p className="mt-5 max-w-[62ch] text-[14px] leading-7 text-ivory-warm/80">
            {t.explore.villagesLead}
          </p>

          <div className="mt-8 grid max-w-2xl grid-cols-2 gap-6 border-t border-ivory-warm/20 pt-6 sm:grid-cols-4">
            <Metric
              tone="light"
              value={String(chapters.length).padStart(2, "0")}
              label={t.explore.pilotVillages}
            />
            <Metric
              tone="light"
              value={String(totals.experiences).padStart(2, "0")}
              label={t.tourist.discover.experiences}
            />
            <Metric
              tone="light"
              value={String(totals.stays).padStart(2, "0")}
              label={t.tourist.discover.stays}
            />
            <Metric
              tone="light"
              value={String(totals.knowledge).padStart(2, "0")}
              label={t.explore.knowledgeEntries}
            />
          </div>

          <nav aria-label={t.nav.villages} className="mt-8 flex flex-wrap gap-2">
            {chapters.map((chapter, index) => (
              <a
                key={chapter.village.slug}
                href={`#${chapter.village.slug}`}
                className="inline-flex min-h-9 items-center gap-2 rounded-full border border-ivory-warm/25 px-3 text-[12px] text-ivory-warm/85 transition-colors hover:border-gold/70 hover:text-gold-bright"
              >
                <span className="font-mono text-[10px] text-ivory-warm/45">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {pick(
                  locale,
                  chapter.village.nameEn,
                  chapter.village.nameTa,
                  chapter.village.nameHi
                )}
              </a>
            ))}
          </nav>
        </div>
        <div aria-hidden="true" className="relative h-10 w-full sm:h-14">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </section>

      {dataNote ? (
        <div className="editorial-shell pt-6">
          <Alert variant="info">{dataNote}</Alert>
        </div>
      ) : null}

      {/* ======================== CHAPTERS ======================== */}
      <div className="surface-ivory">
        {chapters.length === 0 ? (
          <div className="editorial-shell py-20">
            <p className="font-serif text-[1.5rem] font-semibold text-foreground">
              {t.explore.emptyTitle}
            </p>
            <p className="mt-2 max-w-[52ch] text-[13px] leading-6 text-muted-foreground">
              {t.explore.emptyBody}
            </p>
          </div>
        ) : null}

        {chapters.map((chapter, index) => {
          const { village, counts } = chapter;
          const image = imageryForVillage(village.slug);
          const flip = index % 2 === 1;

          return (
            <section
              key={village.villageCode}
              id={village.slug}
              aria-labelledby={`${village.slug}-title`}
              className="scroll-mt-24 border-t border-outline/20"
            >
              <div className="editorial-shell py-12 md:py-16">
                <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
                  <Reveal
                    className={
                      flip ? "lg:col-span-6 lg:order-2" : "lg:col-span-6 lg:order-1"
                    }
                  >
                    <Link
                      href={`/villages/${village.slug}`}
                      className="group block"
                      aria-label={pick(locale, village.nameEn, village.nameTa, village.nameHi)}
                    >
                      <div className="image-frame image-frame-zoom aspect-[4/3]">
                        <BackgroundPhoto image={image} />
                        <div aria-hidden="true" className="scrim-base absolute inset-0" />
                        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
                          <span className="font-mono text-[10px] tracking-[0.16em] text-ivory-warm/80 uppercase">
                            {village.villageCode}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ivory-warm">
                            {t.explore.viewVillage}
                            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </Reveal>

                  <div
                    className={
                      flip
                        ? "lg:col-span-6 lg:order-1 lg:pr-8"
                        : "lg:col-span-6 lg:order-2 lg:pl-8"
                    }
                  >
                    <Reveal delay={1}>
                      <div className="flex items-center justify-between gap-3">
                        <IndexMark current={index + 1} total={chapters.length} tone="dark" />
                        <VerificationBadge status={village.verificationStatus} size="sm" />
                      </div>

                      <h2
                        id={`${village.slug}-title`}
                        className="mt-3 font-serif text-[1.85rem] leading-[1.1] font-semibold text-foreground sm:text-[2.4rem]"
                      >
                        {pick(locale, village.nameEn, village.nameTa, village.nameHi)}
                      </h2>
                      <p className="mt-1 text-[12px] text-terracotta-deep">
                        {village.nameTa} · {village.nameHi}
                      </p>

                      <p className="mt-3 max-w-[48ch] font-serif text-[1.1rem] leading-snug text-forest-soft">
                        {pick(locale, village.taglineEn, village.taglineTa, village.taglineHi)}
                      </p>

                      <p className="mt-3 max-w-[56ch] text-[13px] leading-6 text-muted-foreground">
                        {pick(
                          locale,
                          village.heritageSummaryEn,
                          village.heritageSummaryTa,
                          village.heritageSummaryHi
                        )}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <MarkerBadge>{village.regionClassification}</MarkerBadge>
                        <MarkerBadge>
                          <MapPin aria-hidden="true" className="h-3 w-3" />
                          {village.district}
                        </MarkerBadge>
                        {chapter.hasCircuit ? (
                          <MarkerBadge tone="evergreen">{t.explore.circuitEyebrow}</MarkerBadge>
                        ) : null}
                      </div>

                      <Ledger
                        className="mt-5"
                        rows={[
                          { label: t.tourist.discover.experiences, value: String(counts.experiences).padStart(2, "0") },
                          { label: t.tourist.discover.stays, value: String(counts.stays).padStart(2, "0") },
                          { label: t.tourist.discover.food, value: String(counts.food).padStart(2, "0") },
                          { label: t.explore.knowledgeEntries, value: String(counts.knowledge).padStart(2, "0") },
                          {
                            label: t.villages.capacityLabel,
                            value: village.dailyVisitorCapacity ?? t.villages.capacityPending,
                          },
                        ]}
                      />

                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        <Link
                          href={`/villages/${village.slug}`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-emerald-canopy px-5 text-[13px] font-semibold text-ivory-cream transition-colors hover:bg-emerald-moss"
                        >
                          {t.explore.viewVillage}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/villages/${village.slug}/book`}
                          className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-outline/40 px-5 text-[13px] font-medium text-foreground transition-colors hover:border-terracotta-deep hover:text-terracotta-deep"
                        >
                          {t.tourist.discover.requestVisit}
                        </Link>
                      </div>
                    </Reveal>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* ======================== CLOSING ======================== */}
      <section className="on-dark bg-emerald-canopy text-ivory-warm">
        <div className="editorial-shell flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
          <div>
            <Eyebrow tone="ivory">{t.explore.circuitEyebrow}</Eyebrow>
            <h2 className="mt-3 font-serif text-[1.5rem] leading-tight font-semibold sm:text-[1.9rem]">
              {t.explore.circuitTitle}
            </h2>
            <p className="mt-2 max-w-[52ch] text-[13px] leading-6 text-ivory-warm/75">
              {t.explore.circuitLead}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/experiences"
              className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-terracotta-deep px-5 text-[13px] font-semibold text-ivory-cream transition-colors hover:bg-terracotta"
            >
              <Compass className="h-4 w-4" />
              {t.nav.experiences}
            </Link>
            <span className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-ivory-warm/25 px-4 text-[11px] text-ivory-warm/70">
              <Database className="h-3.5 w-3.5 text-gold/70" />
              {dataSource === "supabase" ? t.status.supabaseConnected : t.villages.pilotTag}
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
