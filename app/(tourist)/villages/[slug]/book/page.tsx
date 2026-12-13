import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getPublishedVillageBySlug } from "@/features/villages/repository";
import { getVillageBookingOptions } from "@/features/tourist/repository";
import { BookingRequestForm } from "@/features/bookings/BookingRequestForm";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR } from "@/lib/i18n/format";
import { requirePortalRole } from "@/lib/rbac/guards";
import { Alert } from "@/components/ui/alert";

async function BookVillage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  // A visitor must be signed in before a request can be attributed to them.
  await connection();
  await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    `/villages/${slug}/book`
  );

  const { village } = await getPublishedVillageBySlug(slug);
  if (!village) notFound();

  const options = await getVillageBookingOptions(village.id);

  const hosts = options.custodians.map((custodian) => ({
    id: custodian.id,
    label: custodian.farmName ?? custodian.agriculturalSpeciality,
    meta: custodian.languagesSpoken.join(", "),
  }));

  const experiences = options.experiences.map((experience) => ({
    id: experience.id,
    label: experience.titleEn,
    meta:
      experience.pricePerPersonInr !== null && experience.isPriceVerified
        ? formatLocalizedCurrencyINR(experience.pricePerPersonInr, locale)
        : t.tourist.detail.pending,
  }));

  const stays = options.stays.map((stay) => ({
    id: stay.id,
    label: stay.name,
    meta:
      stay.nightlyRateInr !== null && stay.isPriceVerified
        ? formatLocalizedCurrencyINR(stay.nightlyRateInr, locale)
        : t.tourist.detail.pending,
  }));

  const food = options.food.map((meal) => ({
    id: meal.id,
    label: meal.name,
    meta: meal.mealType,
  }));

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/villages/${slug}`}
        className="inline-flex items-center gap-1.5 font-label text-muted-foreground transition-botanical hover:text-terracotta-deep"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {village.nameEn}
      </Link>

      <div className="mb-10 mt-8 max-w-[52ch]">
        <p className="font-label text-terracotta-deep">{village.villageCode}</p>
        <h1 className="mt-2 font-serif text-[2rem] leading-[1.1] font-semibold tracking-[-0.6px] text-foreground sm:text-[2.6rem] sm:tracking-[-1px]">
          {t.tourist.book.title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {t.tourist.book.subtitle}
        </p>
      </div>

      {hosts.length === 0 ? (
        <Alert variant="warning" className="mb-4">
          {t.tourist.discover.none}
        </Alert>
      ) : null}

      <BookingRequestForm
        villageId={village.id}
        villageName={village.nameEn}
        locale={locale}
        hosts={hosts}
        experiences={experiences}
        stays={stays}
        food={food}
      />
    </main>
  );
}

export default function Page({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-muted-foreground">
          Loading the request form…
        </div>
      }
    >
      <BookVillage params={params} />
    </Suspense>
  );
}
