"use client";

import Link from "next/link";
import { useTranslation } from "@/hooks/useTranslation";
import { BrandLogo } from "./BrandLogo";
import { ContourWatermark, LeafLineArt } from "./HeritageMotifs";

export function Footer() {
  const { t } = useTranslation();

  const explore = [
    { href: "/villages", label: t.nav.villages },
    { href: "/experiences", label: t.nav.experiences },
    { href: "/knowledge", label: t.nav.knowledge },
    { href: "/credits", label: t.nav.credits },
  ];

  const portals = [
    { href: "/mitra", label: t.nav.mitraPortal },
    { href: "/farmer", label: t.nav.farmerPortal },
    { href: "/admin", label: t.nav.adminPortal },
    { href: "/login", label: t.nav.signIn },
  ];

  return (
    <footer className="on-dark relative mt-auto overflow-hidden bg-emerald-deep text-ivory-warm">
      <ContourWatermark className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] text-gold/25" />
      <LeafLineArt className="pointer-events-none absolute -bottom-6 left-6 hidden h-40 w-24 text-ivory-warm/10 md:block" />

      <div className="editorial-shell relative grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <BrandLogo />
          <p className="editorial-measure mt-5 text-[13px] leading-6 text-ivory-warm/70">
            {t.footer.mission}
          </p>
          <p className="mt-4 max-w-[46ch] border-l border-gold/40 pl-3 text-[11px] leading-5 text-ivory-warm/50">
            {t.footer.governanceNote}
          </p>
        </div>

        <nav aria-label="Explore" className="md:col-span-2">
          <p className="font-label text-gold/80">{t.nav.villages}</p>
          <ul className="mt-3 space-y-2">
            {explore.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-[13px] text-ivory-warm/75 transition-colors hover:text-gold-bright"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Portals" className="md:col-span-2">
          <p className="font-label text-gold/80">{t.nav.portals}</p>
          <ul className="mt-3 space-y-2">
            {portals.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-[13px] text-ivory-warm/75 transition-colors hover:text-gold-bright"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <p className="font-label text-gold/80">{t.brand.meaning}</p>
          <p className="mt-3 font-serif text-[1.35rem] leading-7 text-ivory-warm">
            {t.brand.tamilName}
          </p>
          <p className="mt-2 text-[12px] leading-5 text-ivory-warm/60">
            {t.brand.tagline}
          </p>
          <p className="mt-4 inline-flex rounded-full border border-gold/40 px-3 py-1 text-[10px] tracking-[0.14em] text-gold-bright uppercase">
            {t.brand.phaseBadge}
          </p>
        </div>
      </div>

      <div className="relative border-t border-ivory-warm/12">
        <div className="editorial-shell flex flex-wrap items-center justify-between gap-3 py-4 text-[11px] text-ivory-warm/50">
          <p>{t.footer.copyright}</p>
          <p className="font-label text-[10px]">{t.status.rbacEnforced}</p>
        </div>
      </div>
    </footer>
  );
}
