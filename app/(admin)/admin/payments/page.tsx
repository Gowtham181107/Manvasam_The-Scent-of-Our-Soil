import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { AdminNav } from "@/components/shared/PortalNav";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { formatMinorUnits } from "@/lib/payments/money";
import { Metric } from "@/components/shared/Editorial";
import { EmptyState, RegistrySection, StateChip } from "@/components/shared/Registry";
import { ReleaseFinalForm, SettlementPaidForm } from "@/features/payments/PaymentForms";
import { listFinalSettlementsDue, listRecentOrders, listSettlementQueue } from "@/features/payments/repository";

export const metadata = { title: "Payments · Administration" };

async function AdminPayments() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/payments");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [queue, orders, finalsDue] = await Promise.all([
    listSettlementQueue(),
    listRecentOrders(25),
    listFinalSettlementsDue(),
  ]);

  const queuedMinor = queue.reduce((total, row) => total + row.amountMinor, 0);
  const paidMinor = orders
    .filter((order) => order.status === "paid")
    .reduce((total, order) => total + order.amountMinor, 0);

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <AdminNav />

      <section className="border-b border-outline/25 pb-6">
        <h2 className="max-w-[26ch] font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
          {t.admin.payments.title}
        </h2>
        <p className="mt-2 max-w-[62ch] text-sm leading-6 text-muted-foreground">
          {t.admin.payments.subtitle}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Metric value={String(queue.length).padStart(2, "0")} label={t.admin.payments.queueTitle} />
          <Metric value={formatMinorUnits(queuedMinor)} label={t.admin.payments.amount} />
          <Metric value={String(orders.length).padStart(2, "0")} label={t.admin.payments.ordersTitle} />
          <Metric value={formatMinorUnits(paidMinor)} label={t.admin.payments.status} />
        </div>
      </section>

      <div className="mt-8">
        <RegistrySection
          eyebrow={t.admin.payments.queueTitle}
          title={t.admin.payments.queueTitle}
          lead={t.admin.payments.settlementNote}
        >
          {queue.length === 0 ? (
            <EmptyState title={t.admin.payments.queueEmpty} body={t.admin.payments.settlementNote} />
          ) : (
            <ul className="divide-y divide-outline/20">
              {queue.map((row) => (
                <li key={row.id} className="grid gap-3 py-4 md:grid-cols-12 md:items-start">
                  <div className="md:col-span-4">
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {row.bookingReference}
                    </p>
                    <h3 className="mt-1 font-serif text-[1.05rem] font-semibold text-foreground">
                      {row.milestone === "advance"
                        ? t.admin.payments.advance
                        : t.admin.payments.final}
                    </h3>
                    <p className="mt-0.5 text-[12px] leading-5 text-muted-foreground">
                      {row.villageNameEn}
                      {row.arrivalDate
                        ? ` · ${formatLocalizedDate(row.arrivalDate, locale)}`
                        : ""}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 md:col-span-3">
                    <div>
                      <dt className="font-label text-muted-foreground">{t.admin.payments.amount}</dt>
                      <dd className="font-mono text-[13px] text-foreground">
                        {formatMinorUnits(row.amountMinor)}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-label text-muted-foreground">{t.admin.payments.status}</dt>
                      <dd className="mt-0.5">
                        <StateChip tone={row.status === "failed" ? "attention" : "neutral"}>
                          {row.status}
                        </StateChip>
                      </dd>
                    </div>
                  </dl>

                  <div className="md:col-span-5">
                    <SettlementPaidForm settlementId={row.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </RegistrySection>
      </div>

      <div className="mt-10">
        <RegistrySection
          eyebrow={t.admin.payments.finalDueTitle}
          title={t.admin.payments.finalDueTitle}
          lead={t.admin.payments.finalDueNote}
        >
          {finalsDue.length === 0 ? (
            <EmptyState title={t.admin.payments.finalDueEmpty} body={t.admin.payments.finalDueNote} />
          ) : (
            <ul className="divide-y divide-outline/20">
              {finalsDue.map((row) => (
                <li key={row.bookingId} className="grid gap-3 py-4 md:grid-cols-12 md:items-start">
                  <div className="md:col-span-5">
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {row.bookingReference}
                    </p>
                    <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
                      {row.villageNameEn}
                      {row.completedAt ? ` · completed ${formatLocalizedDate(row.completedAt, locale)}` : ""}
                    </p>
                  </div>
                  <div className="md:col-span-7">
                    <ReleaseFinalForm bookingId={row.bookingId} disputeOpen={row.disputeOpen} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </RegistrySection>
      </div>

      <div className="mt-10">
        <RegistrySection
          eyebrow={t.admin.payments.ordersTitle}
          title={t.admin.payments.ordersTitle}
          lead={t.admin.payments.settlementNote}
        >
          {orders.length === 0 ? (
            <EmptyState title={t.admin.payments.ordersEmpty} body={t.admin.payments.subtitle} />
          ) : (
            <ul className="divide-y divide-outline/20">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="grid gap-2 py-3 sm:grid-cols-12 sm:items-center"
                >
                  <p className="font-mono text-[11px] text-muted-foreground sm:col-span-4">
                    {order.bookingReference} · {order.reference}
                  </p>
                  <p className="font-mono text-[13px] text-foreground sm:col-span-2">
                    {formatMinorUnits(order.amountMinor)}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-forest-muted sm:col-span-3">
                    {order.status}
                    {order.verificationSource ? ` · ${order.verificationSource}` : ""}
                  </p>
                  <p className="text-[11px] text-muted-foreground sm:col-span-3 sm:text-right">
                    {formatLocalizedDate(order.createdAt, locale)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </RegistrySection>
      </div>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="PAYMENTS" />}>
      <AdminPayments />
    </Suspense>
  );
}
