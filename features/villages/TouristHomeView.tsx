"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Database,
  Landmark,
  MapPin,
  ShieldCheck,
  Sprout,
  Users,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Village } from "@/types/domain";
import { Alert } from "@/components/ui/alert";
import { VerificationBadge } from "@/components/shared/StatusBadge";
import { Reveal } from "@/components/motion/Reveal";
import {
  ContourWatermark,
  LeafLineArt,
  RidgeDivider,
} from "@/components/shared/HeritageMotifs";
import { EditorialImage, BackgroundPhoto } from "@/components/shared/EditorialImage";
import {
  Eyebrow,
  IndexMark,
  Ledger,
  Metric,
  SectionHeading,
} from "@/components/shared/Editorial";
import { IMAGERY } from "@/lib/media/imagery";

function localizedVillageField(
  village: Village,
  locale: "en" | "ta" | "hi",
  field: "name" | "tagline" | "heritageSummary"
): string {
  if (field === "name") {
    return locale === "ta"
      ? village.nameTa
      : locale === "hi"
        ? village.nameHi
        : village.nameEn;
  }
  if (field === "tagline") {
    return (
      (locale === "ta" ? village.taglineTa : locale === "hi" ? village.taglineHi : village.taglineEn) ??
      village.taglineEn
    );
  }
  return (
    (locale === "ta"
      ? village.heritageSummaryTa
      : locale === "hi"
        ? village.heritageSummaryHi
        : village.heritageSummaryEn) ?? village.heritageSummaryEn
  );
}

export function TouristHomeView({
  villages,
  dataSource,
  dataNote,
  supabaseConfigured,
}: {
  villages: Village[];
  dataSource: "supabase" | "preliminary_baseline";
  dataNote?: string;
  supabaseConfigured: boolean;
}) {
  const { t, locale } = useTranslation();

  const verifiedVillages = villages.filter(
    (village) => village.verificationStatus === "verified"
  ).length;

  const [featured, ...rest] = villages;

  const portalCards = [
    { key: "tourist" as const, href: "/villages", icon: Compass, index: "01" },
    { key: "farmer" as const, href: "/farmer", icon: Sprout, index: "02" },
    { key: "mitra" as const, href: "/mitra", icon: Users, index: "03" },
    { key: "admin" as const, href: "/admin", icon: Landmark, index: "04" },
  ];

  const stages = [
    { label: t.explore.stageMorning, hint: t.explore.stageMorningHint, index: "01" },
    { label: t.explore.stageAfternoon, hint: t.explore.stageAfternoonHint, index: "02" },
    { label: t.explore.stageEvening, hint: t.explore.stageEveningHint, index: "03" },
    { label: t.explore.stageNight, hint: t.explore.stageNightHint, index: "04" },
  ];

  return (
    <main className="flex-1">
      {/* ============================ HERO ============================ */}
      <section
        aria-labelledby="hero-title"
        className="relative isolate flex min-h-[86svh] flex-col justify-end overflow-hidden bg-emerald-deep text-ivory-warm"
      >
        <div className="absolute inset-0">
          <BackgroundPhoto
            image={IMAGERY.heroKalrayan}
            priority
            className="animate-canopy"
          />
        </div>
        <div aria-hidden="true" className="scrim-evergreen absolute inset-0" />
        <div
          aria-hidden="true"
          className="canopy-shaft animate-shaft pointer-events-none absolute -top-32 right-[16%] h-[150%] w-28 rotate-12 sm:w-40"
        />
        <div
          aria-hidden="true"
          className="animate-mist absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(60%_100%_at_50%_100%,rgba(184,201,166,0.22),transparent_70%)]"
        />

        <div className="editorial-shell relative z-10 grid w-full grid-cols-12 items-end gap-8 pb-16 pt-24 lg:pb-24">
          <div className="col-span-12 lg:col-span-8">
            <div className="animate-editorial-in flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-gold/60 bg-emerald-deep/70 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-gold-bright uppercase">
                {t.hero.eyebrow}
              </span>
              <span className="font-mono text-[10px] tracking-[0.16em] text-ivory-warm/70 uppercase">
                {t.brand.tamilName} · {t.brand.meaning}
              </span>
            </div>

            <h1
              id="hero-title"
              className="animate-editorial-in delay-1 mt-6 max-w-[22ch] font-serif text-[2.15rem] leading-[1.04] font-semibold tracking-[-0.025em] text-ivory-warm sm:text-[3rem] lg:text-[4.35rem] lg:leading-[1]"
            >
              {t.hero.title}
            </h1>

            <p className="animate-editorial-in delay-2 mt-6 max-w-[56ch] text-[15px] leading-7 text-ivory-warm/85 sm:text-[16px]">
              {t.hero.description}
            </p>

            <div className="animate-editorial-in delay-3 mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/villages"
                className="inline-flex min-h-12 items-center gap-2 rounded-[2px] bg-terracotta-deep px-6 text-[14px] font-semibold text-ivory-cream ring-1 ring-gold-bright/30 ring-inset transition-colors duration-200 hover:bg-terracotta"
              >
                {t.hero.exploreVillages}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/experiences"
                className="inline-flex min-h-12 items-center gap-2 rounded-[2px] border border-ivory-warm/35 px-6 text-[14px] font-medium text-ivory-warm transition-colors duration-200 hover:border-gold/70 hover:text-gold-bright"
              >
                {t.nav.experiences}
              </Link>
            </div>
          </div>

          {/* Pilot index — 01 / 03 */}
          <div className="col-span-12 lg:col-span-4">
            <div className="animate-editorial-in delay-3 border-t border-ivory-warm/20 pt-4">
              <div className="flex items-center justify-between">
                <Eyebrow tone="ivory">{t.explore.pilotVillages}</Eyebrow>
                <span className="font-mono text-[10px] text-ivory-warm/50">
                  {String(villages.length).padStart(2, "0")}
                </span>
              </div>
              <ul className="mt-3 divide-y divide-ivory-warm/12">
                {villages.slice(0, 3).map((village, index) => (
                  <li key={village.villageCode}>
                    <Link
                      href={`/villages/${village.slug}`}
                      className="group flex min-h-11 items-center justify-between gap-3 py-2.5 transition-colors hover:text-gold-bright"
                    >
                      <span className="flex items-baseline gap-3">
                        <span className="font-mono text-[10px] text-ivory-warm/40">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="text-[14px] text-ivory-warm group-hover:text-gold-bright">
                          {localizedVillageField(village, locale, "name")}
                        </span>
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-ivory-warm/40 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold-bright" />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-[11px] leading-5 text-ivory-warm/55">
                {t.hero.verifiedNote}
              </p>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="relative z-10 h-14 w-full sm:h-20">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </section>

      {/* ===================== VERIFICATION ANCHOR ===================== */}
      <section aria-labelledby="anchor-title" className="surface-ivory">
        <div className="editorial-shell grid gap-10 py-12 md:grid-cols-12 md:py-16">
          <div className="md:col-span-4">
            <Eyebrow>{t.explore.readinessEyebrow}</Eyebrow>
            <h2
              id="anchor-title"
              className="mt-3 font-serif text-[1.5rem] leading-tight font-semibold text-foreground sm:text-[1.75rem]"
            >
              {t.explore.readinessTitle}
            </h2>
          </div>

          <div className="md:col-span-8">
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <Metric
                value={String(villages.length).padStart(2, "0")}
                label={t.explore.pilotVillages}
                note={supabaseConfigured ? t.status.supabaseConnected : t.status.supabaseUnconfigured}
              />
              <Metric
                value={String(verifiedVillages).padStart(2, "0")}
                label={t.villages.verificationBadge.verified}
                note={t.villages.verificationBadge.pending_verification}
              />
              <Metric
                value="04"
                label={t.explore.circuitEyebrow}
                note={t.explore.circuitTitle}
              />
            </div>

            <div className="mt-6 grid gap-4 border-t border-outline/25 pt-4 sm:grid-cols-2">
              <p className="border-l-2 border-gold pl-3 text-[11px] leading-5 text-muted-foreground">
                {t.explore.knowledgeConsentNote}
              </p>
              <p className="border-l-2 border-emerald-moss/40 pl-3 text-[11px] leading-5 text-muted-foreground">
                {t.hero.verifiedNote}
              </p>
            </div>
          </div>
        </div>
        {dataNote ? (
          <div className="editorial-shell pb-8">
            <Alert variant="info">{dataNote}</Alert>
          </div>
        ) : null}
      </section>

      {/* ======================= THREE PILOTS ======================= */}
      <section
        id="villages"
        aria-labelledby="pilots-title"
        className="surface-ivory border-t border-outline/15"
      >
        <div className="editorial-shell py-14 md:py-20">
          <Reveal>
            <SectionHeading
              eyebrow={t.explore.villagesEyebrow}
              title={t.home.villagesTitle}
              lead={t.home.villagesSubtitle}
              id="pilots-title"
              actions={
                <Link
                  href="/villages"
                  className="inline-flex min-h-10 items-center gap-2 border-b border-terracotta-deep/40 pb-1 text-[13px] font-semibold text-terracotta-deep transition-colors hover:border-terracotta-deep"
                >
                  {t.explore.viewAllVillages}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
          </Reveal>

          {/* Asymmetrical composition: one featured canvas, two staggered panels. */}
          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {featured ? (
              <Reveal className="lg:col-span-7" delay={1}>
                <article className="group relative">
                  <Link href={`/villages/${featured.slug}`} className="block">
                    <div className="image-frame image-frame-zoom card-surface aspect-[4/3] sm:aspect-[16/11]">
                      <BackgroundPhoto image={IMAGERY.kalrayanRidge} />
                      <div aria-hidden="true" className="scrim-base absolute inset-0" />
                      <div className="absolute inset-0 flex flex-col justify-between p-5 sm:p-7">
                        <div className="flex items-start justify-between gap-3">
                          <span className="font-mono text-[10px] tracking-[0.16em] text-ivory-warm/80 uppercase">
                            {featured.villageCode}
                          </span>
                          <VerificationBadge status={featured.verificationStatus} />
                        </div>
                        <div>
                          <IndexMark current={1} total={villages.length || 3} />
                          <h3 className="mt-2 font-serif text-[1.9rem] leading-tight font-semibold text-ivory-warm sm:text-[2.5rem]">
                            {localizedVillageField(featured, locale, "name")}
                          </h3>
                          <p className="mt-1 text-[13px] text-gold-bright">
                            {featured.nameTa}
                          </p>
                          <p className="mt-3 max-w-[42ch] text-[13px] leading-6 text-ivory-warm/85">
                            {localizedVillageField(featured, locale, "tagline")}
                          </p>
                          <p className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-ivory-warm">
                            {t.explore.viewVillage}
                            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                </article>
              </Reveal>
            ) : null}

            <div className="grid gap-8 lg:col-span-5 lg:content-start">
              {rest.map((village, index) => (
                <Reveal key={village.villageCode} delay={(index + 2) as 2 | 3}>
                  <article className="card-surface group p-2">
                    <Link href={`/villages/${village.slug}`} className="block">
                      <div className="image-frame image-frame-zoom aspect-[16/10]">
                        <BackgroundPhoto
                          image={
                            village.slug === "sitheri-hills"
                              ? IMAGERY.sitheriHills
                              : IMAGERY.paddyKaripatti
                          }
                        />
                      </div>
                      <div className="mt-4 flex items-start justify-between gap-4 px-3">
                        <div>
                          <IndexMark current={index + 2} total={villages.length || 3} tone="dark" />
                          <h3 className="mt-1.5 font-serif text-[1.4rem] leading-tight font-semibold text-foreground">
                            {localizedVillageField(village, locale, "name")}
                          </h3>
                          <p className="mt-0.5 text-[12px] text-terracotta-deep">
                            {village.nameTa}
                          </p>
                        </div>
                        <VerificationBadge status={village.verificationStatus} />
                      </div>
                      <p className="mt-2 max-w-[44ch] px-3 text-[13px] leading-6 text-muted-foreground">
                        {localizedVillageField(village, locale, "tagline")}
                      </p>
                      <p className="mt-3 inline-flex items-center gap-1.5 px-3 pb-3 text-[12px] font-semibold text-terracotta-deep">
                        {t.explore.viewVillage}
                        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                      </p>
                    </Link>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>

          <p className="mt-10 max-w-[70ch] border-l-2 border-gold pl-4 text-[12px] leading-6 text-muted-foreground">
            {t.explore.pendingVerificationNote}
          </p>
        </div>
      </section>

      {/* ====================== MICRO-CIRCUIT ====================== */}
      <section
        aria-labelledby="circuit-title"
        className="on-dark relative overflow-hidden bg-emerald-canopy text-ivory-warm"
      >
        <ContourWatermark className="pointer-events-none absolute -left-32 top-1/2 h-[560px] w-[560px] -translate-y-1/2 text-gold/15" />
        <div className="editorial-shell relative py-14 md:py-20">
          <Reveal>
            <SectionHeading
              eyebrow={t.explore.circuitEyebrow}
              title={t.explore.circuitTitle}
              lead={t.explore.circuitLead}
              tone="light"
              id="circuit-title"
            />
          </Reveal>

          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {stages.map((stage, index) => (
              <Reveal as="li" key={stage.index} delay={(index + 1) as 1 | 2 | 3 | 4}>
                <div className="relative h-full border-t border-ivory-warm/25 pt-5">
                  <span
                    aria-hidden="true"
                    className="absolute -top-[5px] left-0 h-[9px] w-[9px] rounded-full bg-gold-bright"
                  />
                  <p className="font-mono text-[10px] tracking-[0.16em] text-gold/80">
                    {stage.index}
                  </p>
                  <h3 className="mt-2 font-serif text-[1.35rem] leading-tight font-semibold text-ivory-warm">
                    {stage.label}
                  </h3>
                  <p className="mt-1 text-[13px] text-ivory-warm/75">{stage.hint}</p>
                </div>
              </Reveal>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/villages"
              className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-ivory-warm/35 px-5 text-[13px] font-medium text-ivory-warm transition-colors hover:border-gold/70 hover:text-gold-bright"
            >
              {t.explore.viewAllVillages}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <p className="max-w-[46ch] text-[11px] leading-5 text-ivory-warm/50">
              {t.explore.circuitLead}
            </p>
          </div>
        </div>
        <div aria-hidden="true" className="relative h-12 w-full sm:h-16">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </section>

      {/* ======================== THE PEOPLE ======================== */}
      <section aria-labelledby="people-title" className="surface-ivory">
        <div className="editorial-shell grid items-center gap-10 py-14 md:py-20 lg:grid-cols-12">
          <Reveal className="lg:col-span-6">
            <EditorialImage
              image={IMAGERY.farmerPortrait}
              locale={locale}
              ratio="aspect-[4/3] lg:aspect-[5/4]"
              caption={t.explore.storyCaption}
            />
          </Reveal>

          <Reveal className="lg:col-span-5 lg:col-start-8" delay={1}>
            <Eyebrow>{t.explore.storyEyebrow}</Eyebrow>
            <h2
              id="people-title"
              className="mt-3 font-serif text-[1.75rem] leading-[1.15] font-semibold text-foreground sm:text-[2.25rem]"
            >
              {t.explore.storyTitle}
            </h2>
            <p className="mt-4 max-w-[52ch] text-[14px] leading-7 text-muted-foreground">
              {t.explore.storyLead}
            </p>

            <Ledger
              className="mt-6"
              rows={[
                { label: t.explore.permissionLabel, value: t.explore.knowledgeConsentNote },
                { label: t.explore.custodianLabel, value: t.home.pillarsSubtitle },
                { label: t.explore.seasonLabel, value: t.explore.bookingHint },
              ]}
            />

            <Link
              href="/knowledge"
              className="mt-6 inline-flex min-h-11 items-center gap-2 border-b border-terracotta-deep/40 pb-1 text-[13px] font-semibold text-terracotta-deep transition-colors hover:border-terracotta-deep"
            >
              {t.nav.knowledge}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ==================== FOUR-PORTAL DIRECTORY ==================== */}
      <section
        id="portals"
        aria-labelledby="portals-title"
        className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm"
      >
        <LeafLineArt className="pointer-events-none absolute -right-6 top-8 h-64 w-40 text-ivory-warm/8" />
        <div className="editorial-shell relative py-14 md:py-20">
          <Reveal>
            <SectionHeading
              eyebrow={t.nav.portals}
              title={t.home.pillarsTitle}
              lead={t.home.pillarsSubtitle}
              tone="light"
              id="portals-title"
            />
          </Reveal>

          <div className="mt-10 grid gap-px overflow-hidden rounded-[2px] border border-ivory-warm/15 bg-ivory-warm/15 sm:grid-cols-2 lg:grid-cols-4">
            {portalCards.map(({ key, href, icon: Icon, index }, position) => {
              const info = t.portals[key];
              return (
                <Reveal
                  key={key}
                  delay={(position + 1) as 1 | 2 | 3 | 4}
                  className="bg-emerald-deep"
                >
                  <Link
                    href={href}
                    className="group flex h-full flex-col justify-between gap-6 p-6 transition-colors duration-300 hover:bg-emerald-canopy"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="flex h-9 w-9 items-center justify-center rounded-[2px] border border-gold/40 text-gold-bright">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-[10px] text-ivory-warm/35">
                          {index}
                        </span>
                      </div>
                      <h3 className="mt-5 font-serif text-[1.2rem] leading-snug font-semibold text-ivory-warm">
                        {info.title}
                      </h3>
                      <p className="mt-1 font-label text-[10px] text-gold/80">
                        {info.roleLabel}
                      </p>
                      <p className="mt-3 text-[12px] leading-6 text-ivory-warm/70">
                        {info.summary}
                      </p>
                    </div>
                    <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-ivory-warm">
                      {t.home.openPortal}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                    </p>
                  </Link>
                </Reveal>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-ivory-warm/55">
            <span className="inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5 text-gold/70" />
              {dataSource === "supabase" ? t.status.supabaseConnected : t.villages.pilotTag}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-gold/70" />
              {t.status.rbacEnforced}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-gold/70" />
              {t.brand.subtitle}
            </span>
          </div>
        </div>
      </section>

      {/* ========================= CLOSING ========================= */}
      <section className="surface-sand">
        <div className="editorial-shell flex flex-col items-start justify-between gap-6 py-12 md:flex-row md:items-center">
          <div>
            <h2 className="font-serif text-[1.6rem] leading-tight font-semibold text-foreground sm:text-[2rem]">
              {t.explore.villagesTitle}
            </h2>
            <p className="mt-2 max-w-[52ch] text-[13px] leading-6 text-muted-foreground">
              {t.explore.bookingHint}
            </p>
          </div>
          <Link
            href="/villages"
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-[2px] bg-emerald-canopy px-6 text-[14px] font-semibold text-ivory-cream ring-1 ring-gold-bright/25 ring-inset transition-colors hover:bg-emerald-moss"
          >
            {t.hero.exploreVillages}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
