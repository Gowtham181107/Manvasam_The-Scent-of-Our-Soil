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
import { HostDecisionForm } from "@/features/bookings/HostDecisionForm";
import { ConfirmPriceForm, MarkVisitCompletedForm } from "@/features/payments/PaymentForms";
import { getFarmerWorkspace, listIncomingRequests } from "@/features/farmers/repository";

async function FarmerRequests() {
  await connection();
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer/requests"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getFarmerWorkspace(ctx.userId);
  const bookings = workspace.farmerProfileId
    ? await listIncomingRequests(workspace.farmerProfileId)
    : [];

  const pending = bookings.filter((booking) => booking.status === "awaiting_host_response");
  const others = bookings.filter((booking) => booking.status !== "awaiting_host_response");

  return (
    <PortalShell portalKey="farmer" user={ctx.profile}>
      <FarmerNav />

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">{t.farmer.requests.title}</h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.farmer.requests.subtitle}</p>

      {pending.length === 0 ? (
        <Alert variant="info" className="mb-6">{t.farmer.requests.empty}</Alert>
      ) : (
        <div className="mb-8 space-y-4">
          {pending.map((booking) => (
            <Card key={booking.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{booking.bookingReference}</CardTitle>
                  <Badge variant="gold">{t.farmer.requests.pending}</Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>
                  <span className="font-semibold text-foreground">{t.farmer.requests.dates}:</span>{" "}
                  {formatLocalizedDate(booking.arrivalDate, locale)} →{" "}
                  {formatLocalizedDate(booking.departureDate, locale)}
                </p>
                <p>
                  <span className="font-semibold text-foreground">{booking.visitorCount}</span>{" "}
                  {t.farmer.requests.visitors}
                </p>
                <p>
                  <span className="font-semibold text-foreground">{t.farmer.requests.language}:</span>{" "}
                  {booking.languageAssistanceRequired ? booking.preferredLanguage : "—"}
                </p>
                <p>
                  <span className="font-semibold text-foreground">{t.farmer.requests.earnings}:</span>{" "}
                  {formatLocalizedCurrencyINR(
                    booking.farmerAllocationInr + booking.mealAllocationInr,
                    locale
                  )}
                </p>
                <HostDecisionForm bookingReference={booking.bookingReference} />

                {booking.status === "confirmed" ? (
                  <div className="mt-4 border-t border-outline/20 pt-4">
                    <ConfirmPriceForm
                      bookingId={booking.id}
                      totalAmountInr={booking.totalAmountInr}
                      farmerAllocationInr={booking.farmerAllocationInr}
                    />
                  </div>
                ) : null}

                {booking.status === "confirmed" || booking.status === "in_progress" ? (
                  <MarkVisitCompletedForm bookingId={booking.id} />
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {others.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.farmer.requests.others}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {others.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2 last:border-0"
              >
                <span className="font-mono text-xs">{booking.bookingReference}</span>
                <span className="text-muted-foreground">
                  {formatLocalizedDate(booking.arrivalDate, locale)}
                </span>
                <Badge variant={booking.status === "cancelled" ? "neutral" : "forest"}>
                  {booking.status.replace(/_/g, " ")}
                </Badge>
                <span className="font-semibold text-foreground">
                  {formatLocalizedCurrencyINR(
                    booking.farmerAllocationInr + booking.mealAllocationInr,
                    locale
                  )}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="REQUESTS…" />}>
      <FarmerRequests />
    </Suspense>
  );
}
