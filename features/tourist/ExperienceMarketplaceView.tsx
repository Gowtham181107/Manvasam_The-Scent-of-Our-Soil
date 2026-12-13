"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Filter, Sprout, Users } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { formatLocalizedCurrencyINR } from "@/lib/i18n/format";
import type { PublishedExperience } from "@/features/tourist/repository";
import type { ExperienceCategory } from "@/types/domain";
import type { SupportedLocale } from "@/types/i18n";
import { VerificationBadge, MarkerBadge } from "@/components/shared/StatusBadge";
import { BackgroundPhoto } from "@/components/shared/EditorialImage";
import { Eyebrow, Metric } from "@/components/shared/Editorial";
import { Reveal } from "@/components/motion/Reveal";
import { ContourWatermark, RidgeDivider } from "@/components/shared/HeritageMotifs";
import { IMAGERY, type Imagery } from "@/lib/media/imagery";
import { cn } from "@/lib/utils";

/** A documentary image that fits the category, so no card is image-less. */
const CATEGORY_IMAGERY: Record<ExperienceCategory, Imagery> = {
  agricultural_learning: IMAGERY.paddyKaripatti,
  seed_crop_knowledge: IMAGERY.milletField,
  millet_food_workshop: IMAGERY.milletField,
  traditional_craft: IMAGERY.handloom,
  indigenous_farming: IMAGERY.paddySunrise,
  culinary_cultural: IMAGERY.kolam,
  ecological_nature: IMAGERY.sitheriForest,
  knowledge_sharing: IMAGERY.honeyBees,
};

function titleOf(experience: PublishedExperience, locale: SupportedLocale) {
  if (locale === "ta" && experience.titleTa) return experience.titleTa;
  if (locale === "hi" && experience.titleHi) return experience.titleHi;
  return experience.titleEn;
}

function descriptionOf(experience: PublishedExperience, locale: SupportedLocale) {
  if (locale === "ta" && experience.descriptionTa) return experience.descriptionTa;
  if (locale === "hi" && experience.descriptionHi) return experience.descriptionHi;
  return experience.descriptionEn;
}

/**
 * The experience marketplace.
 *
 * Filtering happens in the browser over rows the server already limited to
 * verified, active catalogue entries — the filter narrows what is visible, it can
 * never widen it.
 */
export function ExperienceMarketplaceView({
  experiences,
  villageOptions,
}: {
  experiences: PublishedExperience[];
  villageOptions: { slug: string; name: string }[];
}) {
  const { t, locale } = useTranslation();
  const [village, setVillage] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set(experiences.map((experience) => experience.category));
    return Array.from(set).sort();
  }, [experiences]);

  const visible = useMemo(
    () =>
      experiences.filter((experience) => {
        const villageMatch =
          village === "all" || experience.villageSlug === village;
        const categoryMatch =
          category === "all" || experience.category === category;
        return villageMatch && categoryMatch;
      }),
    [experiences, village, category]
  );

  return (
    <main className="flex-1">
      {/* ========================= HEADER ========================= */}
      <section className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm">
        <ContourWatermark className="pointer-events-none absolute -right-24 -top-20 h-[440px] w-[440px] text-gold/15" />
        <div className="editorial-shell relative pb-12 pt-12 md:pb-16 md:pt-16">
          <Eyebrow tone="ivory">{t.explore.experiencesEyebrow}</Eyebrow>
          <h1 className="animate-editorial-in mt-4 max-w-[22ch] font-serif text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] sm:text-[3rem] lg:text-[3.4rem]">
            {t.explore.experiencesTitle}
          </h1>
          <p className="mt-5 max-w-[62ch] text-[14px] leading-7 text-ivory-warm/80">
            {t.explore.experiencesLead}
          </p>
          <div className="mt-8 flex flex-wrap gap-8 border-t border-ivory-warm/20 pt-6">
            <Metric
              tone="light"
              value={String(experiences.length).padStart(2, "0")}
              label={t.tourist.discover.experiences}
            />
            <Metric
              tone="light"
              value={String(villageOptions.length).padStart(2, "0")}
              label={t.explore.pilotVillages}
            />
          </div>
        </div>
        <div aria-hidden="true" className="relative h-10 w-full sm:h-14">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </section>

      {/* ========================= FILTERS ========================= */}
      <section aria-label={t.explore.categoryLabel} className="surface-sand border-b border-outline/20">
        <div className="editorial-shell flex flex-wrap items-center gap-4 py-4">
          <span className="inline-flex items-center gap-2 font-label text-muted-foreground">
            <Filter aria-hidden="true" className="h-3.5 w-3.5" />
            {t.explore.villageLabel}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[{ slug: "all", name: t.explore.allVillages }, ...villageOptions].map((option) => {
              const active = village === option.slug;
              return (
                <button
                  key={option.slug}
                  type="button"
                  onClick={() => setVillage(option.slug)}
                  aria-pressed={active}
                  className={cn(
                    "min-h-9 rounded-full border px-3.5 text-[12px] font-medium transition-colors",
                    active
                      ? "border-emerald-canopy bg-emerald-canopy text-ivory-cream"
                      : "border-outline/40 bg-surface-elevated text-foreground hover:border-emerald-canopy/60"
                  )}
                >
                  {option.name}
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="category-filter" className="font-label text-muted-foreground">
              {t.explore.categoryLabel}
            </label>
            <select
              id="category-filter"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="field min-h-9 max-w-56 text-[12px]"
            >
              <option value="all">{t.explore.allCategories}</option>
              {categories.map((value) => (
                <option key={value} value={value}>
                  {value.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* ========================= RESULTS ========================= */}
      <section className="surface-ivory">
        <div className="editorial-shell py-10 md:py-14">
          {visible.length === 0 ? (
            <div className="border border-outline/25 bg-surface p-6">
              <p className="font-serif text-[1.35rem] font-semibold text-foreground">
                {t.explore.emptyTitle}
              </p>
              <p className="mt-2 max-w-[52ch] text-[13px] leading-6 text-muted-foreground">
                {t.explore.emptyBody}
              </p>
              <Link
                href="/villages"
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-outline/40 px-4 text-[13px] font-medium text-foreground transition-colors hover:border-terracotta-deep hover:text-terracotta-deep"
              >
                {t.explore.viewAllVillages}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((experience, index) => (
                <Reveal key={experience.id} delay={(index % 3) as 0 | 1 | 2}>
                  <article className="group flex h-full flex-col">
                    <Link
                      href={`/villages/${experience.villageSlug}`}
                      className="image-frame image-frame-zoom block aspect-[4/3]"
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      <BackgroundPhoto
                        image={
                          CATEGORY_IMAGERY[experience.category] ?? IMAGERY.paddyKaripatti
                        }
                      />
                      <div aria-hidden="true" className="scrim-base absolute inset-0" />
                    </Link>

                    <div className="flex flex-1 flex-col border-t border-outline/25 pt-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-label text-terracotta-deep">
                          {experience.villageNameEn}
                        </p>
                        <VerificationBadge status={experience.verificationStatus} size="sm" />
                      </div>

                      <h2 className="mt-2 font-serif text-[1.25rem] leading-snug font-semibold text-foreground">
                        <Link
                          href={`/villages/${experience.villageSlug}`}
                          className="transition-colors hover:text-forest-soft"
                        >
                          {titleOf(experience, locale)}
                        </Link>
                      </h2>

                      <p className="mt-2 line-clamp-3 text-[13px] leading-6 text-muted-foreground">
                        {descriptionOf(experience, locale)}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock aria-hidden="true" className="h-3 w-3" />
                          {experience.durationHours}h
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users aria-hidden="true" className="h-3 w-3" />
                          {experience.maxParticipants}
                        </span>
                        <span className="font-label text-terracotta-deep">
                          {experience.pricePerPersonInr !== null &&
                          experience.isPriceVerified
                            ? `${formatLocalizedCurrencyINR(experience.pricePerPersonInr, locale)} · ${t.explore.perPerson}`
                            : t.explore.pricePending}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <MarkerBadge>{experience.category.replace(/_/g, " ")}</MarkerBadge>
                        {experience.requiresMitraTranslation ? (
                          <MarkerBadge tone="evergreen">{t.explore.mitraSupport}</MarkerBadge>
                        ) : null}
                        {!experience.photographyAllowed ? (
                          <MarkerBadge tone="terracotta">photo · no</MarkerBadge>
                        ) : null}
                      </div>

                      <div className="mt-auto pt-4">
                        <Link
                          href={`/villages/${experience.villageSlug}/book`}
                          className="inline-flex min-h-10 items-center gap-2 border-b border-terracotta-deep/40 pb-1 text-[12px] font-semibold text-terracotta-deep transition-colors hover:border-terracotta-deep"
                        >
                          <Sprout aria-hidden="true" className="h-3.5 w-3.5" />
                          {t.explore.requestVisit}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}

          <p className="mt-10 max-w-[70ch] border-l-2 border-gold pl-4 text-[12px] leading-6 text-muted-foreground">
            {t.explore.pendingVerificationNote}
          </p>
        </div>
      </section>
    </main>
  );
}
