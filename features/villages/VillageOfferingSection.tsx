import Link from "next/link";
import { ArrowRight, Clock, MapPin, ShieldCheck, Users } from "lucide-react";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR } from "@/lib/i18n/format";
import type { SupportedLocale } from "@/types/i18n";
import type { KnowledgeEntry } from "@/types/domain";
import type { VillageBookingOptions } from "@/features/tourist/repository";
import { Eyebrow, Metric } from "@/components/shared/Editorial";
import { MarkerBadge, VerificationBadge } from "@/components/shared/StatusBadge";

function priceLabel(
  priceInr: number | null,
  isVerified: boolean,
  locale: SupportedLocale,
  pendingLabel: string
): string {
  if (priceInr === null || !isVerified) return pendingLabel;
  return formatLocalizedCurrencyINR(priceInr, locale);
}

/** A titled group of offerings; renders nothing at all when the group is empty. */
function OfferingGroup({
  title,
  count,
  emptyLabel,
  children,
}: {
  title: string;
  count: number;
  emptyLabel: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="border-t border-outline/25 pt-5">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-serif text-[1.15rem] font-semibold text-foreground">{title}</h3>
        <span className="font-mono text-[11px] text-muted-foreground">
          {String(count).padStart(2, "0")}
        </span>
      </div>
      {count === 0 ? (
        <p className="mt-2 text-[12px] leading-5 text-muted-foreground">{emptyLabel}</p>
      ) : (
        <div className="mt-3 space-y-3">{children}</div>
      )}
    </section>
  );
}

/**
 * What a tourist may book here. Everything shown comes from rows the database
 * has already filtered to verified and active, and custodian identities come
 * from the curated view, never from farmer_profiles.
 */
export function VillageOfferingSection({
  slug,
  locale,
  options,
  knowledge,
}: {
  slug: string;
  locale: SupportedLocale;
  options: VillageBookingOptions;
  knowledge: KnowledgeEntry[];
}) {
  const t = getDictionary(locale);
  const copy = t.tourist.discover;

  const total =
    options.experiences.length +
    options.stays.length +
    options.food.length +
    options.attractions.length +
    knowledge.length;

  return (
    <section
      id="catalogue"
      aria-labelledby="catalogue-title"
      className="surface-ivory border-t border-outline/20"
    >
      <div className="editorial-shell py-12 md:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Booking aside */}
          <aside className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <Eyebrow>{copy.requestVisit}</Eyebrow>
              <h2
                id="catalogue-title"
                className="mt-3 font-serif text-[1.65rem] leading-tight font-semibold text-foreground sm:text-[2rem]"
              >
                {copy.requestVisit}
              </h2>
              <p className="mt-3 max-w-[38ch] text-[13px] leading-6 text-muted-foreground">
                {copy.none}
              </p>

              <Link
                href={`/villages/${slug}/book`}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-between gap-2 rounded-[2px] bg-emerald-canopy px-5 text-[14px] font-semibold text-ivory-cream transition-colors hover:bg-emerald-moss sm:w-auto"
              >
                {t.explore.requestVisit}
                <ArrowRight className="h-4 w-4" />
              </Link>

              <div className="mt-6 flex gap-8 border-t border-outline/25 pt-4">
                <Metric
                  value={String(options.experiences.length).padStart(2, "0")}
                  label={copy.experiences}
                  size="sm"
                />
                <Metric
                  value={String(knowledge.length).padStart(2, "0")}
                  label={copy.knowledge}
                  size="sm"
                />
              </div>

              <p className="mt-5 flex items-start gap-2 border-t border-outline/25 pt-4 text-[11px] leading-5 text-muted-foreground">
                <ShieldCheck aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-soft" />
                {t.explore.priceNote}
              </p>
              <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
                {t.explore.bookingHint}
              </p>
            </div>
          </aside>

          {/* Catalogue */}
          <div className="space-y-8 lg:col-span-8">
            {total === 0 ? (
              <div className="border border-outline/25 bg-surface p-6">
                <p className="font-serif text-[1.2rem] font-semibold text-foreground">
                  {t.explore.emptyTitle}
                </p>
                <p className="mt-2 max-w-[52ch] text-[13px] leading-6 text-muted-foreground">
                  {t.explore.emptyBody}
                </p>
              </div>
            ) : null}

            <OfferingGroup
              title={copy.experiences}
              count={options.experiences.length}
              emptyLabel={copy.none}
            >
              {options.experiences.map((experience) => (
                <article
                  key={experience.id}
                  className="border-b border-outline/15 pb-3 last:border-0"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-serif text-[1.05rem] font-semibold text-foreground">
                      {locale === "ta" && experience.titleTa
                        ? experience.titleTa
                        : locale === "hi" && experience.titleHi
                          ? experience.titleHi
                          : experience.titleEn}
                    </h4>
                    <VerificationBadge status={experience.verificationStatus} size="sm" />
                  </div>
                  <p className="mt-1 max-w-[60ch] text-[13px] leading-6 text-muted-foreground">
                    {locale === "ta" && experience.descriptionTa
                      ? experience.descriptionTa
                      : locale === "hi" && experience.descriptionHi
                        ? experience.descriptionHi
                        : experience.descriptionEn}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock aria-hidden="true" className="h-3 w-3" />
                      {experience.durationHours}h
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users aria-hidden="true" className="h-3 w-3" />
                      {experience.maxParticipants}
                    </span>
                    <span className="font-label text-terracotta-deep">
                      {priceLabel(
                        experience.pricePerPersonInr,
                        experience.isPriceVerified,
                        locale,
                        t.explore.pricePending
                      )}
                    </span>
                    {experience.requiresMitraTranslation ? (
                      <MarkerBadge>{t.explore.mitraSupport}</MarkerBadge>
                    ) : null}
                  </div>
                </article>
              ))}
            </OfferingGroup>

            <OfferingGroup title={copy.stays} count={options.stays.length} emptyLabel={copy.none}>
              {options.stays.map((stay) => (
                <article key={stay.id} className="border-b border-outline/15 pb-3 last:border-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-serif text-[1.05rem] font-semibold text-foreground">
                      {stay.name}
                    </h4>
                    <VerificationBadge status={stay.verificationStatus} size="sm" />
                  </div>
                  <p className="mt-1 max-w-[60ch] text-[13px] leading-6 text-muted-foreground">
                    {stay.description}
                  </p>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {stay.accommodationType.replace(/_/g, " ")} · {stay.maxGuests} ·{" "}
                    <span className="font-label text-terracotta-deep">
                      {priceLabel(
                        stay.nightlyRateInr,
                        stay.isPriceVerified,
                        locale,
                        t.explore.pricePending
                      )}
                    </span>
                  </p>
                </article>
              ))}
            </OfferingGroup>

            <OfferingGroup title={copy.food} count={options.food.length} emptyLabel={copy.none}>
              {options.food.map((meal) => (
                <div
                  key={meal.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 border-b border-outline/15 pb-2.5 last:border-0"
                >
                  <div>
                    <p className="text-[13px] font-medium text-foreground">{meal.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {meal.mealType}
                      {meal.dietaryTags.length > 0 ? ` · ${meal.dietaryTags.join(", ")}` : ""}
                    </p>
                  </div>
                  <span className="font-label text-terracotta-deep">
                    {priceLabel(
                      meal.pricePerPersonInr,
                      meal.isPriceVerified,
                      locale,
                      t.explore.pricePending
                    )}
                  </span>
                </div>
              ))}
            </OfferingGroup>

            <OfferingGroup
              title={copy.custodians}
              count={options.custodians.length}
              emptyLabel={copy.none}
            >
              {options.custodians.map((custodian) => (
                <div key={custodian.id} className="border-b border-outline/15 pb-2.5 last:border-0">
                  <p className="text-[13px] font-medium text-foreground">
                    {custodian.farmName ?? custodian.agriculturalSpeciality}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {custodian.agriculturalSpeciality}
                    {custodian.maxVisitorsPerSession
                      ? ` · ${custodian.maxVisitorsPerSession} ${t.explore.participants.toLowerCase()}`
                      : ""}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {custodian.languagesSpoken.map((language) => (
                      <MarkerBadge key={language}>{language.toUpperCase()}</MarkerBadge>
                    ))}
                    {!custodian.photographyAllowed ? (
                      <MarkerBadge tone="terracotta">photo · no</MarkerBadge>
                    ) : null}
                  </div>
                </div>
              ))}
            </OfferingGroup>

            <OfferingGroup
              title={copy.attractions}
              count={options.attractions.length}
              emptyLabel={copy.none}
            >
              {options.attractions.map((attraction) => (
                <div
                  key={attraction.id}
                  className="flex items-baseline justify-between gap-3 border-b border-outline/15 pb-2 last:border-0"
                >
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-foreground">
                    <MapPin aria-hidden="true" className="h-3 w-3 text-terracotta" />
                    {attraction.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {attraction.distanceKm === null ? "—" : `${attraction.distanceKm} km`}
                  </span>
                </div>
              ))}
            </OfferingGroup>

            <OfferingGroup
              title={copy.knowledge}
              count={knowledge.length}
              emptyLabel={t.explore.emptyBody}
            >
              {knowledge.map((entry) => (
                <article key={entry.id} className="border-b border-outline/15 pb-3 last:border-0">
                  <h4 className="font-serif text-[1.05rem] font-semibold text-foreground">
                    {locale === "ta" && entry.titleTa
                      ? entry.titleTa
                      : locale === "hi" && entry.titleHi
                        ? entry.titleHi
                        : entry.titleEn}
                  </h4>
                  <p className="mt-1 max-w-[60ch] text-[13px] leading-6 text-muted-foreground">
                    {entry.summary}
                  </p>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {t.farmer.knowledge.attribution}:{" "}
                    <span className="text-foreground">
                      {entry.attributionName ?? "—"}
                    </span>
                    {entry.attributionRole ? ` · ${entry.attributionRole}` : ""}
                  </p>
                </article>
              ))}
              <Link
                href="/knowledge"
                className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-semibold text-terracotta-deep hover:underline"
              >
                {t.nav.knowledge}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </OfferingGroup>
          </div>
        </div>
      </div>
    </section>
  );
}
