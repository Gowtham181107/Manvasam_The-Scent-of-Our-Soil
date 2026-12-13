"use client";

import Link from "next/link";
import { ArrowLeft, Leaf, MapPin, ShieldAlert, Sprout } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { Village } from "@/types/domain";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        {t.villages.backToHome}
      </Link>

      <div className="mb-8 space-y-4 border-b border-border pb-8">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="neutral">
            {t.villages.codeLabel}: {village.villageCode}
          </Badge>
          <VerificationBadge status={village.verificationStatus} />
          <Badge variant="forest">{t.villages.pilotTag}</Badge>
          <Badge variant="neutral">
            {dataSource === "supabase"
              ? t.status.supabaseConnected
              : t.villages.pilotTag}
          </Badge>
        </div>

        <div>
          <h1 className="font-serif text-4xl font-bold text-foreground">
            {name}
          </h1>
          <p className="mt-1 text-sm font-medium text-terracotta-deep">
            {village.nameEn} · {village.nameTa} · {village.nameHi}
          </p>
        </div>

        <p className="text-lg font-medium text-forest">{tagline}</p>
        <p className="text-base leading-relaxed text-muted-foreground">
          {summary}
        </p>

        <div className="flex flex-wrap gap-4 pt-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-terracotta" />
            <strong className="text-foreground">{t.villages.districtLabel}:</strong>{" "}
            {village.district}, {village.state}
          </span>
          <span>
            <strong className="text-foreground">{t.villages.capacityLabel}:</strong>{" "}
            {village.dailyVisitorCapacity ?? t.villages.capacityPending}
          </span>
        </div>
      </div>

      <Alert variant="warning" className="mb-8">
        {t.villages.phase2Notice}
      </Alert>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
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
            <CardTitle className="flex items-center gap-2 text-lg">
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
            <CardTitle className="text-lg">{t.villages.guidelinesLabel}</CardTitle>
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
            <CardTitle className="flex items-center gap-2 text-lg">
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
    </main>
  );
}
