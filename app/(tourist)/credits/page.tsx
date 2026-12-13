import type { Metadata } from "next";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { IMAGERY } from "@/lib/media/imagery";
import { Eyebrow } from "@/components/shared/Editorial";
import { ContourWatermark } from "@/components/shared/HeritageMotifs";

export const metadata: Metadata = {
  title: "Photo credits",
  description:
    "Attribution and licence for every photograph used on MANVASAM, all sourced from Wikimedia Commons.",
};

export default async function CreditsPage() {
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const images = Object.entries(IMAGERY);

  return (
    <main className="flex-1">
      <section className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm">
        <ContourWatermark className="pointer-events-none absolute -right-20 -top-20 h-[380px] w-[380px] text-gold/15" />
        <div className="editorial-shell relative py-12 md:py-16">
          <Eyebrow tone="ivory">{t.explore.creditsEyebrow}</Eyebrow>
          <h1 className="mt-4 max-w-[24ch] font-serif text-[2rem] leading-tight font-semibold sm:text-[2.75rem]">
            {t.explore.creditsTitle}
          </h1>
          <p className="mt-5 max-w-[62ch] text-[14px] leading-7 text-ivory-warm/80">
            {t.explore.creditsLead}
          </p>
        </div>
      </section>

      <section className="surface-ivory">
        <div className="editorial-shell py-10 md:py-14">
          <ul className="divide-y divide-outline/20 border-y border-outline/20">
            {images.map(([key, image]) => (
              <li key={key} className="grid gap-2 py-4 sm:grid-cols-12 sm:gap-6">
                <p className="text-[13px] leading-6 text-foreground sm:col-span-5">
                  {image.alt[locale]}
                </p>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-[12px] leading-5 sm:col-span-7 sm:grid-cols-3">
                  <div>
                    <dt className="font-label text-muted-foreground">
                      {t.explore.creditsAuthor}
                    </dt>
                    <dd className="text-foreground">{image.credit.author}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-muted-foreground">
                      {t.explore.creditsLicence}
                    </dt>
                    <dd className="text-foreground">{image.credit.licence}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-muted-foreground">
                      {t.explore.creditsSource}
                    </dt>
                    <dd>
                      <a
                        href={image.credit.source}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-terracotta-deep underline underline-offset-2 hover:text-terracotta"
                      >
                        Wikimedia Commons
                      </a>
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>

          <p className="mt-8 max-w-[70ch] border-l-2 border-gold pl-4 text-[12px] leading-6 text-muted-foreground">
            {t.explore.storyCaption}
          </p>
        </div>
      </section>
    </main>
  );
}
