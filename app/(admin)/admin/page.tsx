import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedNumber } from "@/lib/i18n/format";
import { getImpactSummary, listPendingVerifications } from "@/features/admin/repository";

async function AdminDashboard() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [impact, pending] = await Promise.all([
    getImpactSummary(),
    listPendingVerifications(),
  ]);

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <PortalNav
        items={[
          { href: "/admin", label: t.admin.nav.dashboard },
          { href: "/admin/verifications", label: t.admin.nav.verifications },
          { href: "/admin/bookings", label: t.admin.nav.bookings },
          { href: "/admin/mitras", label: t.admin.nav.mitras },
          { href: "/admin/grievances", label: t.admin.nav.grievances },
        ]}
      />

      <div className="mb-10 max-w-[65ch]">
        <p className="font-label text-terracotta-deep">{t.admin.dashboard.title}</p>
        <h2 className="mt-2 font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
          {t.admin.dashboard.impact}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {t.admin.dashboard.subtitle}
        </p>
      </div>

      {/* Platform totals — one rule, four mono figures. */}
      <div className="grid grid-cols-2 gap-8 border-y border-border py-6 lg:grid-cols-4">
        {[
          { label: t.admin.dashboard.bookings, value: impact.totals.bookings, href: "/admin/bookings" },
          { label: t.admin.dashboard.visitors, value: impact.totals.visitors, href: "/admin/bookings" },
          { label: t.admin.dashboard.verifiedOfferings, value: impact.totals.verifiedOfferings, href: "/admin/verifications" },
          { label: t.admin.dashboard.knowledgeEntries, value: impact.totals.knowledgeEntries, href: "/admin/verifications" },
        ].map((item) => (
          <Link key={item.label} href={item.href} className="group block">
            <p className="font-label text-muted-foreground">{item.label}</p>
            <p className="mt-2 font-metric text-foreground transition-botanical group-hover:text-terracotta">
              {formatLocalizedNumber(item.value, locale)}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Village registry — the substance, given the wide column. */}
        <section className="lg:col-span-7">
          <h3 className="border-b border-border pb-3 font-serif text-[1.35rem] font-semibold text-foreground">
            {t.admin.dashboard.villages}
          </h3>

          <div className="mt-2 divide-y divide-border">
            {impact.villages.map((village) => (
              <div key={village.villageId} className="py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <p className="font-serif text-[1.15rem] font-semibold text-foreground">
                    {village.villageName}
                  </p>
                  <p className="font-label text-muted-foreground">
                    {village.verifiedExperiences + village.verifiedStays} {t.admin.dashboard.verifiedOfferings.toLowerCase()}
                  </p>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-4">
                  <div>
                    <dt className="font-label text-muted-foreground">{t.admin.dashboard.bookings}</dt>
                    <dd className="mt-1 font-metric text-foreground">{village.bookings}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-muted-foreground">{t.admin.dashboard.visitors}</dt>
                    <dd className="mt-1 font-metric text-foreground">{village.visitors}</dd>
                  </div>
                  <div>
                    <dt className="font-label text-muted-foreground">{t.admin.dashboard.knowledgeEntries}</dt>
                    <dd className="mt-1 font-metric text-foreground">{village.knowledgeEntries}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </section>

        {/* Verification queue and the platform boundary. */}
        <aside className="lg:col-span-5 lg:border-l lg:border-border lg:pl-10">
          <h3 className="border-b border-border pb-3 font-serif text-[1.35rem] font-semibold text-foreground">
            {t.admin.dashboard.pendingVerifications}
          </h3>

          <div className="mt-4 flex items-end justify-between gap-4">
            <p className="font-metric text-terracotta-deep">{pending.length}</p>
            <Link
              href="/admin/verifications"
              className="font-label text-terracotta-deep transition-botanical hover:text-terracotta"
            >
              {t.admin.dashboard.viewAll} →
            </Link>
          </div>

          {pending.length > 0 ? (
            <ul className="mt-4 divide-y divide-border border-t border-border">
              {pending.slice(0, 5).map((item) => (
                <li key={`${item.kind}-${item.id}`} className="flex items-baseline justify-between gap-3 py-3">
                  <span className="text-sm text-foreground">{item.title}</span>
                  <span className="font-label text-muted-foreground">{item.kind}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 max-w-[45ch] text-sm leading-6 text-muted-foreground">
              {t.admin.verifications.empty}
            </p>
          )}

          <div className="mt-8 space-y-2 border-t border-border pt-6">
            <Link href="/admin/bookings" className="block font-label text-foreground transition-botanical hover:text-terracotta">
              {t.admin.nav.bookings} →
            </Link>
            <Link href="/admin/mitras" className="block font-label text-foreground transition-botanical hover:text-terracotta">
              {t.admin.nav.mitras} →
            </Link>
            <Link href="/admin/grievances" className="block font-label text-foreground transition-botanical hover:text-terracotta">
              {t.admin.nav.grievances} →
            </Link>
            <Link href="/admin/impact" className="block font-label text-foreground transition-botanical hover:text-terracotta">
              {t.admin.impact.title} →
            </Link>
          </div>
        </aside>
      </div>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Verifying Administrator access…
        </div>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}
