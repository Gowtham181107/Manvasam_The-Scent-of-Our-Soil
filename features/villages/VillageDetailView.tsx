"use client";

import Link from "next/link";
import { ArrowLeft, Leaf, ShieldAlert, Sprout } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Village } from "@/types/domain";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VerificationBadge } from "@/components/shared/StatusBadge";

export function VillageDetailView({
  village,
  dataSource,
}: {
  village: Village;
  dataSource: "supabase" | "preliminary_baseline";
}) {
  const { t, locale } = useTranslation();

  const name =
    locale === "ta"
      ? village.nameTa
      : locale === "hi"
        ? village.nameHi
        : village.nameEn;

  const tagline =
    (locale === "ta"
      ? village.taglineTa
      : locale === "hi"
        ? village.taglineHi
        : village.taglineEn) ?? village.taglineEn;

  const summary =
    (locale === "ta"
      ? village.heritageSummaryTa
      : locale === "hi"
        ? village.heritageSummaryHi
        : village.heritageSummaryEn) ?? village.heritageSummaryEn;

  return (
    <main className="flex-1">
      {/* Full-bleed destination hero: deep emerald band, editorial display type. */}
      <section className="bg-emerald-deep text-ivory-warm">
        <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-8 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-label text-ivory-warm/70 transition-botanical hover:text-gold-bright"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.villages.backToHome}
          </Link>

          <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-label text-gold-bright">{village.villageCode}</span>
            <span className="h-3 w-px bg-ivory-warm/25" aria-hidden="true" />
            <VerificationBadge status={village.verificationStatus} />
            <span className="font-label text-ivory-warm/60">{t.villages.pilotTag}</span>
          </div>

          <h1 className="mt-5 max-w-[20ch] font-serif text-[2.4rem] leading-[1.05] font-semibold tracking-[-0.8px] sm:text-[3.25rem] sm:leading-[1.03] sm:tracking-[-1.2px]">
            {name}
          </h1>

          <p className="mt-3 text-sm text-ivory-warm/70">
            {village.nameEn} · {village.nameTa} · {village.nameHi}
          </p>

          <p className="mt-6 max-w-[52ch] font-serif text-xl leading-snug text-gold-bright">
            {tagline}
          </p>

          <p className="mt-4 max-w-[65ch] text-[15px] leading-7 text-ivory-warm/80">
            {summary}
          </p>

          <dl className="mt-10 flex flex-wrap gap-x-12 gap-y-5 border-t border-ivory-warm/15 pt-6">
            <div>
              <dt className="font-label text-ivory-warm/50">{t.villages.districtLabel}</dt>
              <dd className="mt-1.5 text-sm text-ivory-warm/90">
                {village.district}, {village.state}
              </dd>
            </div>
            <div>
              <dt className="font-label text-ivory-warm/50">{t.villages.capacityLabel}</dt>
              <dd className="mt-1.5 font-metric text-gold-bright">
                {village.dailyVisitorCapacity ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="font-label text-ivory-warm/50">{t.villages.codeLabel}</dt>
              <dd className="mt-1.5 font-label text-ivory-warm/90">{village.villageCode}</dd>
            </div>
            <div>
              <dt className="font-label text-ivory-warm/50">{t.status.supabaseConnected.split(" ")[0]}</dt>
              <dd className="mt-1.5 font-label text-ivory-warm/70">
                {dataSource === "supabase"
                  ? t.status.supabaseConnected
                  : t.villages.pilotTag}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Alert variant="warning" className="mb-8">
        {t.villages.phase2Notice}
      </Alert>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-[1.25rem] font-semibold">
              <Sprout className="h-4 w-4 text-forest" />
              {t.villages.uniquenessLabel}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <p>{village.agriculturalUniquenessEn}</p>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground">
                {t.villages.cropsLabel}
              </p>
              <ul className="list-disc space-y-1 pl-5">
                {village.traditionalCrops.map((crop) => (
                  <li key={crop}>{crop}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-[1.25rem] font-semibold">
              <Leaf className="h-4 w-4 text-terracotta" />
              {t.villages.craftsLabel}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-muted-foreground">
            <ul className="list-disc space-y-1 pl-5">
              {village.traditionalCrafts.map((craft) => (
                <li key={craft}>{craft}</li>
              ))}
            </ul>
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-foreground">
                {t.villages.languagesLabel}
              </p>
              <p>{village.supportedLanguages.join(", ").toUpperCase()}</p>
            </div>
            {village.readinessNotes ? (
              <div className="rounded-xl bg-surface p-3 text-xs">
                <p className="font-semibold text-foreground">
                  {t.villages.readinessLabel}
                </p>
                <p className="mt-1">{village.readinessNotes}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-[1.25rem] font-semibold">{t.villages.guidelinesLabel}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              {village.visitorGuidelines.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-[1.25rem] font-semibold">
              <ShieldAlert className="h-4 w-4 text-terracotta" />
              {t.villages.restrictionsLabel}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
              {village.sustainabilityRestrictions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      </div>
    </main>
  );
}
