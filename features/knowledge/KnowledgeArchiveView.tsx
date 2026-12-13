"use client";

import Link from "next/link";
import { ArrowRight, Leaf, Quote, ShieldCheck } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { PublishedKnowledgeEntry } from "@/features/knowledge/repository";
import type { SupportedLocale } from "@/types/i18n";
import { MarkerBadge } from "@/components/shared/StatusBadge";
import { BackgroundPhoto } from "@/components/shared/EditorialImage";
import { Eyebrow, Metric } from "@/components/shared/Editorial";
import { Reveal } from "@/components/motion/Reveal";
import { ContourWatermark, LeafLineArt, RidgeDivider } from "@/components/shared/HeritageMotifs";
import { IMAGERY } from "@/lib/media/imagery";

function titleOf(entry: PublishedKnowledgeEntry, locale: SupportedLocale) {
  if (locale === "ta" && entry.titleTa) return entry.titleTa;
  if (locale === "hi" && entry.titleHi) return entry.titleHi;
  return entry.titleEn;
}

/**
 * The living knowledge archive.
 *
 * Only entries the database considers publicly shareable reach this page. The
 * interface never offers a way to look deeper: if a practice is restricted, it
 * simply is not here.
 */
export function KnowledgeArchiveView({
  entries,
  villages,
}: {
  entries: PublishedKnowledgeEntry[];
  villages: { slug: string; name: string; count: number }[];
}) {
  const { t, locale } = useTranslation();

  return (
    <main className="flex-1">
      {/* ========================= HEADER ========================= */}
      <section className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm">
        <ContourWatermark className="pointer-events-none absolute -left-28 -top-28 h-[480px] w-[480px] text-gold/12" />
        <LeafLineArt className="pointer-events-none absolute -right-2 bottom-0 hidden h-52 w-32 text-ivory-warm/10 md:block" />
        <div className="editorial-shell relative pb-12 pt-12 md:pb-16 md:pt-16">
          <Eyebrow tone="ivory">{t.explore.knowledgeEyebrow}</Eyebrow>
          <h1 className="animate-editorial-in mt-4 max-w-[24ch] font-serif text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.02em] sm:text-[3rem] lg:text-[3.4rem]">
            {t.explore.knowledgeTitle}
          </h1>
          <p className="mt-5 max-w-[62ch] text-[14px] leading-7 text-ivory-warm/80">
            {t.explore.knowledgeLead}
          </p>

          <div className="mt-8 flex flex-wrap gap-8 border-t border-ivory-warm/20 pt-6">
            <Metric
              tone="light"
              value={String(entries.length).padStart(2, "0")}
              label={t.explore.knowledgeEntries}
            />
            <Metric
              tone="light"
              value={String(villages.length).padStart(2, "0")}
              label={t.explore.pilotVillages}
            />
          </div>

          <p className="mt-6 flex max-w-[62ch] items-start gap-2 border-l-2 border-gold pl-4 text-[12px] leading-6 text-ivory-warm/70">
            <ShieldCheck aria-hidden="true" className="mt-1 h-3.5 w-3.5 shrink-0 text-gold-bright" />
            {t.explore.knowledgeConsentNote}
          </p>
        </div>
        <div aria-hidden="true" className="relative h-10 w-full sm:h-14">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </section>

      {/* ========================= ARCHIVE ========================= */}
      <section className="surface-ivory">
        <div className="editorial-shell py-10 md:py-14">
          {entries.length === 0 ? (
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
            <div className="grid gap-10 lg:grid-cols-12">
              <aside className="lg:col-span-3">
                <div className="lg:sticky lg:top-24">
                  <Eyebrow>{t.explore.villageLabel}</Eyebrow>
                  <ul className="mt-3 divide-y divide-outline/20 border-y border-outline/20">
                    {villages.map((village) => (
                      <li key={village.slug}>
                        <Link
                          href={`/villages/${village.slug}`}
                          className="flex items-baseline justify-between gap-3 py-2.5 text-[13px] text-foreground transition-colors hover:text-terracotta-deep"
                        >
                          {village.name}
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {String(village.count).padStart(2, "0")}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 text-[11px] leading-5 text-muted-foreground">
                    {t.explore.permissionSacred}
                  </p>
                </div>
              </aside>

              <div className="lg:col-span-9">
                <div className="grid gap-6 md:grid-cols-2">
                  {entries.map((entry, index) => (
                    <Reveal key={entry.id} delay={(index % 2) as 0 | 1}>
                      <article className="flex h-full flex-col border-t border-outline/30 pt-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <MarkerBadge>{entry.villageNameEn}</MarkerBadge>
                          <MarkerBadge tone="evergreen">
                            {entry.permissionLevel === "public"
                              ? t.explore.permissionPublic
                              : t.explore.permissionRestricted}
                          </MarkerBadge>
                          <MarkerBadge>{entry.category.replace(/_/g, " ")}</MarkerBadge>
                        </div>

                        <h2 className="mt-3 font-serif text-[1.25rem] leading-snug font-semibold text-foreground">
                          {titleOf(entry, locale)}
                        </h2>

                        <p className="mt-2 text-[13px] leading-6 text-muted-foreground">
                          {entry.summary}
                        </p>

                        {entry.body ? (
                          <details className="group mt-3">
                            <summary className="inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 text-[12px] font-semibold text-terracotta-deep [&::-webkit-details-marker]:hidden">
                              {t.explore.readFull}
                              <span
                                aria-hidden="true"
                                className="text-[10px] transition-transform duration-200 group-open:rotate-90"
                              >
                                ›
                              </span>
                            </summary>
                            <p className="mt-2 border-l border-outline/30 pl-3 text-[13px] leading-6 text-foreground">
                              {entry.body}
                            </p>
                          </details>
                        ) : null}

                        <div className="mt-auto pt-4">
                          <p className="flex items-start gap-2 border-t border-outline/20 pt-3 text-[11px] leading-5 text-muted-foreground">
                            <Quote aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0 text-terracotta" />
                            <span>
                              <span className="font-label text-foreground">
                                {t.explore.custodianLabel}:
                              </span>{" "}
                              {entry.attributionName ?? "—"}
                              {entry.attributionRole ? ` · ${entry.attributionRole}` : ""}
                            </span>
                          </p>
                          {entry.seasonNote ? (
                            <p className="mt-1.5 flex items-start gap-2 text-[11px] leading-5 text-muted-foreground">
                              <Leaf aria-hidden="true" className="mt-0.5 h-3 w-3 shrink-0 text-forest-soft" />
                              <span>
                                <span className="font-label text-foreground">
                                  {t.explore.seasonLabel}:
                                </span>{" "}
                                {entry.seasonNote}
                              </span>
                            </p>
                          ) : null}
                          <Link
                            href={`/villages/${entry.villageSlug}`}
                            className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold text-forest-soft transition-colors hover:text-emerald-moss"
                          >
                            {t.explore.viewVillage}
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        </div>
                      </article>
                    </Reveal>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ========================= CLOSING ========================= */}
      <section className="on-dark relative overflow-hidden bg-emerald-canopy text-ivory-warm">
        <div className="absolute inset-0 opacity-25">
          <BackgroundPhoto image={IMAGERY.paddySunrise} />
        </div>
        <div className="editorial-shell relative flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
          <div>
            <Eyebrow tone="ivory">{t.explore.storyEyebrow}</Eyebrow>
            <h2 className="mt-3 max-w-[24ch] font-serif text-[1.5rem] leading-tight font-semibold sm:text-[1.9rem]">
              {t.explore.storyTitle}
            </h2>
            <p className="mt-2 max-w-[52ch] text-[13px] leading-6 text-ivory-warm/75">
              {t.explore.storyLead}
            </p>
          </div>
          <Link
            href="/experiences"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[2px] bg-terracotta-deep px-5 text-[13px] font-semibold text-ivory-cream transition-colors hover:bg-terracotta"
          >
            {t.nav.experiences}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </main>
  );
}
