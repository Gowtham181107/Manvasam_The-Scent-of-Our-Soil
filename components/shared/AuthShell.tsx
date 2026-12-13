import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BackgroundPhoto } from "./EditorialImage";
import { Eyebrow } from "./Editorial";
import { RidgeDivider } from "./HeritageMotifs";
import { IMAGERY } from "@/lib/media/imagery";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { getServerLocale } from "@/lib/i18n/locale-cookie";

/**
 * Sign-in and registration sit on an editorial split: a documentary photograph of
 * the hills on one side, the form on the other. The photograph is decorative —
 * the heading and the form carry the meaning.
 */
export async function AuthShell({
  eyebrow,
  title,
  lead,
  children,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  return (
    <main className="flex flex-1 flex-col lg:grid lg:grid-cols-12">
      <section className="on-dark relative isolate hidden overflow-hidden bg-emerald-deep text-ivory-warm lg:col-span-5 lg:block">
        <BackgroundPhoto image={IMAGERY.heroKalrayan} priority className="animate-canopy" />
        <div aria-hidden="true" className="scrim-evergreen absolute inset-0" />
        <div className="relative flex h-full min-h-[540px] flex-col justify-between p-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] text-ivory-warm/70 transition-colors hover:text-gold-bright"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.villages.backToHome}
          </Link>

          <div>
            <p className="font-serif text-[1.6rem] leading-tight font-semibold text-ivory-warm">
              {t.brand.tamilName}
            </p>
            <p className="mt-1 font-label text-gold-bright">
              {t.brand.name} · {t.brand.meaning}
            </p>
            <p className="mt-5 max-w-[34ch] text-[13px] leading-6 text-ivory-warm/75">
              {t.brand.tagline}
            </p>
          </div>

          <p className="border-l-2 border-gold pl-3 text-[11px] leading-5 text-ivory-warm/55">
            {t.footer.governanceNote}
          </p>
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-10">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center px-4 py-12 sm:px-6 lg:col-span-7">
        <div className="w-full max-w-md">
          <Eyebrow>{eyebrow}</Eyebrow>
          <h1 className="mt-3 font-serif text-[1.9rem] leading-tight font-semibold text-foreground">
            {title}
          </h1>
          <p className="mt-2 max-w-[46ch] text-[13px] leading-6 text-muted-foreground">{lead}</p>
          <div className="mt-6">{children}</div>
        </div>
      </section>
    </main>
  );
}
