"use client";

import Link from "next/link";
import {
  ArrowRight,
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
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { VerificationBadge } from "@/components/shared/StatusBadge";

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

  const portalCards = [
    {
      key: "tourist" as const,
      href: "/#villages",
      icon: Compass,
      accent: "bg-forest-tint text-forest",
    },
    {
      key: "mitra" as const,
      href: "/mitra",
      icon: Users,
      accent: "bg-terracotta-tint text-terracotta-deep",
    },
    {
      key: "farmer" as const,
      href: "/farmer",
      icon: Sprout,
      accent: "bg-gold-soft/70 text-foreground",
    },
    {
      key: "admin" as const,
      href: "/admin",
      icon: Landmark,
      accent: "bg-forest-tint text-forest",
    },
  ];

  return (
    <main className="flex-1">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden border-b border-border bg-forest text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(9,42,32,0) 0%, rgba(9,42,32,0.55) 62%, rgba(9,42,32,0.92) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent"
        />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <div className="space-y-6 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="gold" className="border-gold/50 bg-gold/20 text-gold-soft">
                {t.brand.phaseBadge}
              </Badge>
              <span className="text-xs font-semibold uppercase tracking-widest text-gold-soft/90">
                {t.hero.eyebrow}
              </span>
            </div>

            <h1 className="font-serif text-[2rem] leading-[1.12] font-semibold tracking-[-0.5px] text-white sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06] lg:tracking-[-1.2px]">
              {t.hero.title}
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              {t.hero.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#villages"
                className={buttonVariants({
                  variant: "secondary",
                  size: "lg",
                })}
              >
                {t.hero.exploreVillages}
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#portals"
                className="inline-flex h-12 items-center justify-center rounded border border-white/25 bg-white/5 px-6 text-base font-semibold text-white transition-botanical hover:bg-white/15"
              >
                {t.hero.portalDirectory}
              </a>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="border-l border-white/20 pl-6">
              <p className="font-serif text-2xl font-semibold text-gold-bright">
                {t.brand.tamilName}
              </p>
              <p className="mt-1 text-sm text-white/85">
                {t.brand.name} · {t.brand.meaning}
              </p>
              <p className="mt-5 max-w-[46ch] text-[13px] leading-6 text-white/70">
                {t.hero.verifiedNote}
              </p>
              <dl className="mt-6 space-y-3 border-t border-white/15 pt-4">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="font-label text-white/55">Database</dt>
                  <dd className="font-label text-gold-bright">
                    {supabaseConfigured
                      ? t.status.supabaseConnected
                      : t.status.supabaseUnconfigured}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="font-label text-white/55">Access</dt>
                  <dd className="font-label text-white/90">
                    {t.status.rbacEnforced}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Pilot Villages */}
      <section
        id="villages"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-serif text-3xl font-bold text-foreground">
              {t.home.villagesTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t.home.villagesSubtitle}
            </p>
          </div>
          <Badge variant={dataSource === "supabase" ? "forest" : "gold"}>
            <Database className="h-3.5 w-3.5" />
            {dataSource === "supabase"
              ? t.status.supabaseConnected
              : t.villages.pilotTag}
          </Badge>
        </div>

        {dataNote ? (
          <Alert variant="info" className="mb-8">
            {dataNote}
          </Alert>
        ) : null}

        <div className="grid gap-6 md:grid-cols-3">
          {villages.map((village) => (
            <Card key={village.villageCode} className="flex flex-col justify-between">
              <div>
                <CardHeader className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-muted-foreground">
                      {village.villageCode}
                    </span>
                    <VerificationBadge status={village.verificationStatus} />
                  </div>
                  <div>
                    <CardTitle className="font-serif text-[1.6rem] leading-tight font-semibold tracking-[-0.25px]">
                      {localizedVillageField(village, locale, "name")}
                    </CardTitle>
                    <p className="mt-1.5 text-[13px] text-terracotta-deep">
                      {village.nameTa}
                    </p>
                  </div>
                  <CardDescription className="font-medium text-foreground">
                    {localizedVillageField(village, locale, "tagline")}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {localizedVillageField(village, locale, "heritageSummary")}
                  </p>

                  <div className="space-y-2 border-y border-border py-3 text-[13px]">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-label flex items-center gap-1.5 text-muted-foreground">
                        <MapPin className="h-3 w-3 text-terracotta" />
                        {t.villages.districtLabel}
                      </span>
                      <span className="text-right text-foreground">{village.district}</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-label text-muted-foreground">
                        {t.villages.capacityLabel}
                      </span>
                      <span className="font-label text-foreground">
                        {village.dailyVisitorCapacity ?? t.villages.capacityPending}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </div>

              <CardFooter>
                <Link
                  href={`/villages/${village.slug}`}
                  className="group flex w-full items-center justify-between border-t border-border pt-3 text-sm font-semibold text-terracotta-deep transition-botanical hover:text-terracotta"
                >
                  <span>{t.home.viewVillage}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </section>

      {/* Four Interconnected Portals */}
      <section
        id="portals"
        className="border-t border-border bg-surface/70 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-2xl space-y-2">
            <h2 className="font-serif text-3xl font-bold text-foreground">
              {t.home.pillarsTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t.home.pillarsSubtitle}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {portalCards.map(({ key, href, icon: Icon, accent }) => {
              const info = t.portals[key];
              return (
                <Card key={key} className="flex flex-col justify-between">
                  <CardHeader>
                    <div
                      className={`mb-2 inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle>{info.title}</CardTitle>
                    <CardDescription>{info.roleLabel}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {info.summary}
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-xs font-medium text-forest">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {info.status}
                    </p>
                  </CardContent>
                  <CardFooter>
                    <Link
                      href={href}
                      className={buttonVariants({
                        variant: "subtle",
                        size: "sm",
                        className: "w-full justify-between",
                      })}
                    >
                      <span>{t.home.openPortal}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
