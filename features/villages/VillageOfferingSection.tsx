import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR } from "@/lib/i18n/format";
import type { SupportedLocale } from "@/types/i18n";
import { listPublishedKnowledgeForVillage } from "@/features/knowledge/repository";
import type { VillageBookingOptions } from "@/features/tourist/repository";

function priceLabel(
  priceInr: number | null,
  isVerified: boolean,
  locale: SupportedLocale,
  pendingLabel: string
): string {
  if (priceInr === null || !isVerified) return pendingLabel;
  return formatLocalizedCurrencyINR(priceInr, locale);
}

/**
 * What a tourist may book here. Everything shown comes from rows the database
 * has already filtered to verified and active, and custodian identities come
 * from the curated view, never from farmer_profiles.
 */
export async function VillageOfferingSection({
  villageId,
  slug,
  locale,
  options,
}: {
  villageId: string;
  slug: string;
  locale: SupportedLocale;
  options: VillageBookingOptions;
}) {
  const t = getDictionary(locale);
  const copy = t.tourist.discover;
  const knowledge = await listPublishedKnowledgeForVillage(villageId);

  const isEmpty =
    options.experiences.length === 0 &&
    options.stays.length === 0 &&
    options.food.length === 0 &&
    options.custodians.length === 0;

  return (
    <section className="mx-auto w-full max-w-5xl px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-2xl font-bold text-foreground">
          {copy.requestVisit}
        </h2>
        <Link href={`/villages/${slug}/book`} className={buttonVariants({ size: "lg" })}>
          {copy.requestVisit}
        </Link>
      </div>

      {isEmpty ? <Alert variant="info">{copy.none}</Alert> : null}

      <div className="grid gap-6 md:grid-cols-2">
        {options.experiences.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{copy.experiences}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {options.experiences.map((experience) => (
                <div key={experience.id} className="border-b border-border pb-2 last:border-0">
                  <p className="font-medium text-foreground">{experience.titleEn}</p>
                  <p className="text-muted-foreground">{experience.descriptionEn}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {experience.durationHours}h ·{" "}
                    {priceLabel(
                      experience.pricePerPersonInr,
                      experience.isPriceVerified,
                      locale,
                      t.tourist.detail.pending
                    )}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {options.stays.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{copy.stays}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {options.stays.map((stay) => (
                <div key={stay.id} className="border-b border-border pb-2 last:border-0">
                  <p className="font-medium text-foreground">{stay.name}</p>
                  <p className="text-muted-foreground">{stay.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stay.accommodationType.replace(/_/g, " ")} ·{" "}
                    {priceLabel(
                      stay.nightlyRateInr,
                      stay.isPriceVerified,
                      locale,
                      t.tourist.detail.pending
                    )}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {options.food.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{copy.food}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {options.food.map((meal) => (
                <div key={meal.id} className="border-b border-border pb-2 last:border-0">
                  <p className="font-medium text-foreground">{meal.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {meal.mealType} ·{" "}
                    {priceLabel(
                      meal.pricePerPersonInr,
                      meal.isPriceVerified,
                      locale,
                      t.tourist.detail.pending
                    )}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {options.custodians.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{copy.custodians}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {options.custodians.map((custodian) => (
                <div key={custodian.id} className="border-b border-border pb-2 last:border-0">
                  <p className="font-medium text-foreground">
                    {custodian.farmName ?? custodian.agriculturalSpeciality}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {custodian.agriculturalSpeciality}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {custodian.languagesSpoken.map((language) => (
                      <Badge key={language} variant="neutral">
                        {language}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {options.attractions.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{copy.attractions}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {options.attractions.map((attraction) => (
                <div key={attraction.id} className="flex justify-between gap-3">
                  <span className="text-foreground">{attraction.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {attraction.distanceKm === null ? "—" : `${attraction.distanceKm} km`}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {knowledge.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{copy.knowledge}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {knowledge.map((entry) => (
                <div key={entry.id} className="border-b border-border pb-2 last:border-0">
                  <p className="font-medium text-foreground">{entry.titleEn}</p>
                  <p className="text-muted-foreground">{entry.summary}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t.farmer.knowledge.attribution}: {entry.attributionName}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </section>
  );
}
