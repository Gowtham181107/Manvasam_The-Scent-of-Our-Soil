import Link from "next/link";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { RidgeDivider } from "@/components/shared/HeritageMotifs";

/**
 * A missing page, in the same voice as the rest of the site.
 *
 * An unknown village slug is not an error state: it is a page that does not
 * exist, so it gets a real answer and a way back rather than a stack trace.
 */
export default async function NotFound() {
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  return (
    <main className="flex flex-1 flex-col bg-emerald-deep text-ivory-warm">
      <div className="editorial-shell flex flex-1 flex-col justify-center py-20">
        <p className="font-label text-gold-bright">404 · {t.brand.name}</p>
        <h1 className="mt-4 max-w-[24ch] font-serif text-[2rem] leading-[1.1] font-semibold sm:text-[2.75rem]">
          {t.explore.emptyTitle}
        </h1>
        <p className="mt-4 max-w-[54ch] text-[14px] leading-7 text-ivory-warm/80">
          {t.explore.emptyBody}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/villages"
            className="inline-flex min-h-11 items-center rounded-[2px] bg-terracotta-deep px-5 text-[13px] font-semibold text-ivory-cream transition-colors hover:bg-terracotta"
          >
            {t.explore.viewAllVillages}
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-[2px] border border-ivory-warm/35 px-5 text-[13px] font-medium text-ivory-warm transition-colors hover:border-gold/70 hover:text-gold-bright"
          >
            {t.nav.home}
          </Link>
        </div>
      </div>
      <div aria-hidden="true" className="relative h-12 w-full">
        <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
      </div>
    </main>
  );
}
