import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { FarmerNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR, formatLocalizedDate } from "@/lib/i18n/format";
import { summariseEarnings } from "@/lib/bookings/earnings";
import { getBookingFinancials } from "@/features/bookings/repository";
import { getFarmerWorkspace, listIncomingRequests } from "@/features/farmers/repository";
import { listFarmerSettlements } from "@/features/payments/repository";
import { formatMinorUnits } from "@/lib/payments/money";

async function FarmerEarnings() {
  await connection();
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer/earnings"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getFarmerWorkspace(ctx.userId);
  const bookings = workspace.farmerProfileId
    ? await listIncomingRequests(workspace.farmerProfileId)
    : [];
  const earnings = summariseEarnings(bookings);
  const settlements = workspace.farmerProfileId ? await listFarmerSettlements() : [];

  return (
    <PortalShell portalKey="farmer" user={ctx.profile}>
      <FarmerNav />

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">{t.farmer.earnings.title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.farmer.earnings.subtitle}</p>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">{t.farmer.earnings.total}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">
              {formatLocalizedCurrencyINR(earnings.recordedInr, locale)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">{t.farmer.earnings.settledTotal}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-forest">
              {formatLocalizedCurrencyINR(earnings.completedInr, locale)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">{t.farmer.earnings.pendingTotal}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-terracotta-deep">
              {formatLocalizedCurrencyINR(earnings.pendingInr, locale)}
            </p>
          </CardContent>
        </Card>
      </div>

      <section className="mt-8">
        <h3 className="border-b border-outline/25 pb-2 font-serif text-[1.2rem] font-semibold text-foreground">
          {t.farmer.earnings.settlementTitle}
        </h3>
        <p className="mt-2 max-w-[60ch] text-[12px] leading-5 text-muted-foreground">
          {t.farmer.earnings.settlementNote}
        </p>

        {settlements.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">{t.farmer.earnings.settlementEmpty}</p>
        ) : (
          <ul className="mt-4 divide-y divide-outline/20">
            {settlements.map((row) => (
              <li key={row.id} className="grid gap-2 py-3 sm:grid-cols-12 sm:items-center">
                <p className="font-mono text-[11px] text-muted-foreground sm:col-span-3">
                  {row.bookingReference}
                </p>
                <p className="text-[13px] text-foreground sm:col-span-3">
                  {row.milestone === "advance" ? t.admin.payments.advance : t.admin.payments.final}
                </p>
                <p className="font-mono text-[13px] text-foreground sm:col-span-2">
                  {formatMinorUnits(row.amountMinor)}
                </p>
                <p className="text-[11px] uppercase tracking-[0.14em] text-forest-muted sm:col-span-2">
                  {row.status}
                </p>
                <p className="text-[11px] text-muted-foreground sm:col-span-2 sm:text-right">
                  {row.paidAt
                    ? formatLocalizedDate(row.paidAt, locale)
                    : formatLocalizedDate(row.eligibleAt, locale)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {earnings.lines.length === 0 ? (
        <Alert variant="info">{t.farmer.earnings.empty}</Alert>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const financials = getBookingFinancials(booking);
            return (
              <Card key={booking.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">{booking.bookingReference}</CardTitle>
                    <Badge variant={booking.status === "cancelled" ? "neutral" : "forest"}>
                      {booking.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="text-sm">
                  <p className="mb-3 text-xs text-muted-foreground">
                    {formatLocalizedDate(booking.arrivalDate, locale)} ·{" "}
                    {booking.visitorCount} {t.farmer.requests.visitors}
                  </p>
                  <ul className="space-y-1">
                    {financials.lines.map((line) => (
                      <li key={line.key} className="flex justify-between gap-4">
                        <span className="text-muted-foreground">{line.label}</span>
                        <span className="font-medium text-foreground">
                          {formatLocalizedCurrencyINR(line.amountInr, locale)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex justify-between gap-4 border-t border-border pt-2 font-semibold">
                    <span>{t.farmer.earnings.total}</span>
                    <span>{formatLocalizedCurrencyINR(financials.totalInr, locale)}</span>
                  </p>
                  <p className="mt-2 text-xs">
                    {financials.balanced ? (
                      <span className="text-forest">{t.farmer.earnings.balanced}</span>
                    ) : (
                      <span className="font-semibold text-terracotta-deep">
                        {t.farmer.earnings.unbalanced}
                      </span>
                    )}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="EARNINGS…" />}>
      <FarmerEarnings />
    </Suspense>
  );
}
