"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Leaf, ShieldAlert, Sprout } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Attraction, FoodOffering, MicroCircuit, Village } from "@/types/domain";
import { VerificationBadge, MarkerBadge } from "@/components/shared/StatusBadge";
import { BackgroundPhoto } from "@/components/shared/EditorialImage";
import { CircuitTimeline } from "@/components/shared/CircuitTimeline";
import { Eyebrow, Ledger, Metric } from "@/components/shared/Editorial";
import { Reveal } from "@/components/motion/Reveal";
import { RidgeDivider } from "@/components/shared/HeritageMotifs";
import { imageryForVillage, IMAGERY } from "@/lib/media/imagery";
import { formatLocalizedCurrencyINR } from "@/lib/i18n/format";
import { ACCENT_STYLES, identityForVillage } from "./village-identity";
import type { SupportedLocale } from "@/types/i18n";

function pick(
  locale: SupportedLocale,
  en: string,
  ta: string | null,
  hi: string | null
): string {
  return (locale === "ta" ? ta : locale === "hi" ? hi : en) ?? en;
}

export function VillageDetailView({
  village,
  dataSource,
  circuit,
  counts,
  food = [],
  attractions = [],
}: {
  village: Village;
  dataSource: "supabase" | "preliminary_baseline";
  circuit: MicroCircuit | null;
  counts: { experiences: number; stays: number; food: number; knowledge: number };
  food?: FoodOffering[];
  attractions?: Attraction[];
}) {
  const { t, locale } = useTranslation();
  const image = imageryForVillage(village.slug);
  const identity = identityForVillage(village.slug);
  const accent = ACCENT_STYLES[identity.accent];

  const name = pick(locale, village.nameEn, village.nameTa, village.nameHi);
  const tagline = pick(locale, village.taglineEn, village.taglineTa, village.taglineHi);
  const summary = pick(
    locale,
    village.heritageSummaryEn,
    village.heritageSummaryTa,
    village.heritageSummaryHi
  );

  const verifiedOfferings = counts.experiences + counts.stays + counts.food;

  return (
    <main className="flex-1">
      {/* ===================== DESTINATION HERO ===================== */}
      <section className="on-dark relative isolate overflow-hidden bg-emerald-deep text-ivory-warm">
        <div className="absolute inset-0">
          <BackgroundPhoto image={image} priority className="animate-canopy" />
        </div>
        <div aria-hidden="true" className="scrim-evergreen absolute inset-0" />
        <div
          aria-hidden="true"
          className="canopy-shaft animate-shaft pointer-events-none absolute -top-32 right-[20%] h-[150%] w-28 rotate-12 sm:w-40"
        />

        <div className="editorial-shell relative z-10 pb-14 pt-6 lg:pb-20">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px]">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-ivory-warm/70 transition-colors hover:text-gold-bright"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.villages.backToHome}
            </Link>
            <span aria-hidden="true" className="text-ivory-warm/30">
              /
            </span>
            <Link
              href="/villages"
              className="text-ivory-warm/70 transition-colors hover:text-gold-bright"
            >
              {t.nav.villages}
            </Link>
          </nav>

          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[10px] tracking-[0.16em] text-gold-bright">
                  {village.villageCode}
                </span>
                <span aria-hidden="true" className="h-3 w-px bg-ivory-warm/25" />
                <VerificationBadge status={village.verificationStatus} />
                <MarkerBadge tone="evergreen">{t.villages.pilotTag}</MarkerBadge>
              </div>

              <h1 className="animate-editorial-in mt-5 max-w-[18ch] font-serif text-[2.4rem] leading-[1.04] font-semibold tracking-[-0.02em] sm:text-[3.4rem] lg:text-[4rem]">
                {name}
              </h1>

              <p className="mt-2 text-[13px] text-ivory-warm/70">
                {village.nameEn} · {village.nameTa} · {village.nameHi}
              </p>

              <p className="mt-5 max-w-[46ch] font-serif text-[1.3rem] leading-snug text-gold-bright sm:text-[1.5rem]">
                {tagline}
              </p>

              <p className="mt-4 max-w-[60ch] text-[14px] leading-7 text-ivory-warm/85">
                {summary}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={`/villages/${village.slug}/book`}
                  className="inline-flex min-h-12 items-center gap-2 rounded-[2px] bg-terracotta-deep px-6 text-[14px] font-semibold text-ivory-cream ring-1 ring-gold-bright/30 ring-inset transition-colors hover:bg-terracotta"
                >
                  {t.tourist.discover.requestVisit}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#catalogue"
                  className="inline-flex min-h-12 items-center gap-2 rounded-[2px] border border-ivory-warm/35 px-6 text-[14px] font-medium text-ivory-warm transition-colors hover:border-gold/70 hover:text-gold-bright"
                >
                  {t.tourist.discover.experiences}
                </a>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="border-t border-ivory-warm/20 pt-4">
                <dl className="grid grid-cols-2 gap-5">
                  <div>
                    <dt className="font-label text-ivory-warm/50">{t.villages.districtLabel}</dt>
                    <dd className="mt-1.5 text-[13px] leading-5 text-ivory-warm/90">
                      {village.district}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-ivory-warm/50">
                      {t.villages.capacityLabel}
                    </dt>
                    <dd className="mt-1.5 font-mono text-[1.2rem] text-gold-bright">
                      {village.dailyVisitorCapacity ?? "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-ivory-warm/50">{t.explore.verifiedOffering}</dt>
                    <dd className="mt-1.5 font-mono text-[1.2rem] text-gold-bright">
                      {String(verifiedOfferings).padStart(2, "0")}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-label text-ivory-warm/50">
                      {t.explore.knowledgeEntries}
                    </dt>
                    <dd className="mt-1.5 font-mono text-[1.2rem] text-gold-bright">
                      {String(counts.knowledge).padStart(2, "0")}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 text-[11px] leading-5 text-ivory-warm/55">
                  {dataSource === "supabase" ? t.status.supabaseConnected : t.villages.pilotTag} ·{" "}
                  {village.state}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="relative z-10 h-12 w-full sm:h-16">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </section>

      {/* ===================== READINESS LEDGER ===================== */}
      <section aria-labelledby="readiness-title" className="surface-ivory">
        <div className="editorial-shell grid gap-10 py-12 md:py-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Eyebrow>{t.explore.readinessEyebrow}</Eyebrow>
            <h2
              id="readiness-title"
              className="mt-3 font-serif text-[1.65rem] leading-tight font-semibold text-foreground sm:text-[2rem]"
            >
              {t.explore.readinessTitle}
            </h2>
            <p className="mt-4 max-w-[48ch] text-[13px] leading-6 text-muted-foreground">
              {t.explore.pendingVerificationNote}
            </p>
            <p className="mt-4 border-l-2 border-gold pl-4 text-[12px] leading-6 text-muted-foreground">
              {t.villages.phase2Notice}
            </p>
          </div>

          <div className="lg:col-span-7">
            <Ledger
              rows={[
                {
                  label: t.villages.verificationBadge.pending_verification,
                  value: <VerificationBadge status={village.verificationStatus} size="sm" />,
                },
                {
                  label: t.villages.capacityLabel,
                  value: village.dailyVisitorCapacity ?? t.villages.capacityPending,
                },
                {
                  label: t.tourist.discover.experiences,
                  value: String(counts.experiences).padStart(2, "0"),
                },
                {
                  label: t.tourist.discover.stays,
                  value: String(counts.stays).padStart(2, "0"),
                },
                {
                  label: t.tourist.discover.food,
                  value: String(counts.food).padStart(2, "0"),
                },
                {
                  label: t.explore.knowledgeEntries,
                  value: String(counts.knowledge).padStart(2, "0"),
                },
                {
                  label: t.villages.languagesLabel,
                  value: village.supportedLanguages.join(" · ").toUpperCase(),
                },
                {
                  label: t.explore.seasonLabel,
                  value: village.seasonalAvailabilityNote ?? "—",
                },
              ]}
            />
            {village.readinessNotes ? (
              <p className="mt-4 border-t border-outline/20 pt-3 text-[11px] leading-5 text-muted-foreground">
                <span className="font-label text-terracotta-deep">{t.villages.readinessLabel}: </span>
                {village.readinessNotes}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {/* ===================== VILLAGE IDENTITY ===================== */}
      <section aria-labelledby="identity-title" className="surface-ivory">
        <div className="editorial-shell py-10 md:py-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className={`h-[3px] w-16 ${accent.rule}`} aria-hidden="true" />
              <h2
                id="identity-title"
                className="mt-4 max-w-[34ch] font-serif text-[1.5rem] leading-[1.2] font-semibold text-foreground sm:text-[1.95rem]"
              >
                {identity.emphasis[locale]}
              </h2>

              <div className="mt-5">
                <p className="font-label text-muted-foreground">
                  {t.villages.uniquenessLabel}
                </p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {identity.threads.map((thread) => (
                    <li
                      key={thread.label.en}
                      className={`rounded-[2px] border px-2.5 py-1 text-[12px] ${accent.chip}`}
                    >
                      {thread.label[locale]}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 max-w-[56ch] text-[11px] leading-5 text-muted-foreground">
                  {t.explore.knowledgeConsentNote}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                {identity.imagery.detail.map((key) => (
                  <div key={key} className="image-frame image-frame-zoom card-surface aspect-[3/4]">
                    <BackgroundPhoto image={IMAGERY[key]} />
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-muted-foreground">
                {t.explore.creditsLead}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== HERITAGE ===================== */}
      <section aria-labelledby="heritage-title" className="surface-sand border-y border-outline/20">
        <div className="editorial-shell py-12 md:py-16">
          <Reveal>
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <Eyebrow>{t.villages.uniquenessLabel}</Eyebrow>
                <h2
                  id="heritage-title"
                  className="mt-3 font-serif text-[1.65rem] leading-tight font-semibold text-foreground sm:text-[2rem]"
                >
                  {t.villages.uniquenessLabel}
                </h2>
                <p className="mt-4 max-w-[52ch] text-[14px] leading-7 text-muted-foreground">
                  {village.agriculturalUniquenessEn}
                </p>

                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div>
                    <p className="flex items-center gap-2 font-label text-forest-soft">
                      <Sprout aria-hidden="true" className="h-3.5 w-3.5" />
                      {t.villages.cropsLabel}
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-foreground">
                      {village.traditionalCrops.map((crop) => (
                        <li key={crop} className="border-b border-outline/15 pb-1.5 last:border-0">
                          {crop}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="flex items-center gap-2 font-label text-terracotta-deep">
                      <Leaf aria-hidden="true" className="h-3.5 w-3.5" />
                      {t.villages.craftsLabel}
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-foreground">
                      {village.traditionalCrafts.map((craft) => (
                        <li key={craft} className="border-b border-outline/15 pb-1.5 last:border-0">
                          {craft}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="image-frame image-frame-zoom card-surface aspect-[4/5] sm:mt-8">
                    <BackgroundPhoto image={IMAGERY.kolam} />
                  </div>
                  <div className="image-frame image-frame-zoom card-surface aspect-[4/5]">
                    <BackgroundPhoto image={IMAGERY.handloom} />
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
                  {t.explore.creditsLead}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===================== MICRO-CIRCUIT ===================== */}
      <section aria-labelledby="circuit-title" className="surface-ivory">
        <div className="editorial-shell py-12 md:py-16">
          <Reveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>{t.explore.circuitEyebrow}</Eyebrow>
                <h2
                  id="circuit-title"
                  className="mt-3 font-serif text-[1.65rem] leading-tight font-semibold text-foreground sm:text-[2rem]"
                >
                  {t.explore.circuitTitle}
                </h2>
                <p className="mt-3 max-w-[56ch] text-[13px] leading-6 text-muted-foreground">
                  {t.explore.circuitLead}
                </p>
              </div>
              <div className="flex gap-8">
                <Metric
                  value={String(counts.experiences).padStart(2, "0")}
                  label={t.tourist.discover.experiences}
                  size="sm"
                />
                <Metric
                  value={String(counts.knowledge).padStart(2, "0")}
                  label={t.explore.knowledgeEntries}
                  size="sm"
                />
              </div>
            </div>
            <CircuitTimeline circuit={circuit} />
          </Reveal>
        </div>
      </section>

      {/* ===================== FOOD & NEARBY ===================== */}
      <section aria-labelledby="food-title" className="surface-sand border-t border-outline/20">
        <div className="editorial-shell grid gap-10 py-12 md:grid-cols-2 md:py-14">
          <div>
            <Eyebrow>{t.tourist.discover.food}</Eyebrow>
            <h2
              id="food-title"
              className="mt-3 font-serif text-[1.5rem] leading-tight font-semibold text-foreground"
            >
              {t.tourist.discover.food}
            </h2>
            {food.length === 0 ? (
              <p className="mt-3 max-w-[48ch] text-[13px] leading-6 text-muted-foreground">
                {t.tourist.discover.none}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-outline/20 border-t border-outline/25">
                {food.map((meal) => (
                  <li key={meal.id} className="register-row flex items-baseline justify-between gap-4">
                    <div>
                      <p className="text-[13px] font-medium text-foreground">{meal.name}</p>
                      <p className="text-[11px] text-muted-foreground">{meal.mealType}</p>
                    </div>
                    <span className="font-label text-terracotta-deep">
                      {meal.pricePerPersonInr !== null && meal.isPriceVerified
                        ? formatLocalizedCurrencyINR(meal.pricePerPersonInr, locale)
                        : t.explore.pricePending}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <Eyebrow>{t.tourist.discover.attractions}</Eyebrow>
            <h2 className="mt-3 font-serif text-[1.5rem] leading-tight font-semibold text-foreground">
              {t.tourist.discover.attractions}
            </h2>
            {attractions.length === 0 ? (
              <p className="mt-3 max-w-[48ch] text-[13px] leading-6 text-muted-foreground">
                {t.tourist.discover.none}
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-outline/20 border-t border-outline/25">
                {attractions.map((attraction) => (
                  <li
                    key={attraction.id}
                    className="register-row flex items-baseline justify-between gap-4"
                  >
                    <div>
                      <p className="text-[13px] font-medium text-foreground">
                        {attraction.name}
                      </p>
                      <p className="max-w-[42ch] text-[11px] leading-5 text-muted-foreground">
                        {attraction.description ?? attraction.category}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {attraction.distanceKm === null ? "—" : `${attraction.distanceKm} km`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* ===================== GUIDELINES ===================== */}
      <section aria-labelledby="guidelines-title" className="on-dark bg-emerald-canopy text-ivory-warm">
        <div className="editorial-shell grid gap-10 py-12 md:grid-cols-2 md:py-16">
          <div>
            <Eyebrow tone="ivory">{t.villages.guidelinesLabel}</Eyebrow>
            <h2
              id="guidelines-title"
              className="mt-3 font-serif text-[1.5rem] leading-tight font-semibold"
            >
              {t.villages.guidelinesLabel}
            </h2>
            <ul className="mt-4 space-y-3">
              {village.visitorGuidelines.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 border-t border-ivory-warm/15 pt-3 text-[13px] leading-6 text-ivory-warm/85"
                >
                  <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold-bright" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Eyebrow tone="ivory">{t.villages.restrictionsLabel}</Eyebrow>
            <h2 className="mt-3 flex items-center gap-2 font-serif text-[1.5rem] leading-tight font-semibold">
              <ShieldAlert aria-hidden="true" className="h-4 w-4 text-gold-bright" />
              {t.villages.restrictionsLabel}
            </h2>
            <ul className="mt-4 space-y-3">
              {village.sustainabilityRestrictions.map((item) => (
                <li
                  key={item}
                  className="flex gap-3 border-t border-ivory-warm/15 pt-3 text-[13px] leading-6 text-ivory-warm/85"
                >
                  <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold-bright" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </main>
  );
}
