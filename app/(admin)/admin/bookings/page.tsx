import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { PortalNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { listAllBookings, listMitraOptions } from "@/features/admin/repository";
import { AssignMitraForm, IssueItineraryForm } from "@/features/admin/AdminForms";

async function BookingOversight() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/bookings");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [bookings, mitras] = await Promise.all([listAllBookings(), listMitraOptions()]);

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

      <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
        {t.admin.bookings.title}
      </h2>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        {t.admin.bookings.subtitle}
      </p>

      {bookings.length === 0 ? (
        <Alert variant="info">{t.admin.bookings.empty}</Alert>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <Card key={booking.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{booking.bookingReference}</CardTitle>
                  <Badge variant={booking.status === "cancelled" ? "neutral" : "forest"}>
                    {booking.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>
                  {formatLocalizedDate(booking.arrivalDate, locale)} →{" "}
                  {formatLocalizedDate(booking.departureDate, locale)} ·{" "}
                  {booking.visitorCount} {t.admin.dashboard.visitors.toLowerCase()}
                </p>
                {booking.languageAssistanceRequired ? (
                  <p className="text-xs">
                    {t.mitra.assignments.language}: {booking.preferredLanguage}
                  </p>
                ) : null}
                <div className="mt-3">
                  <AssignMitraForm
                    bookingId={booking.id}
                    farmerId={booking.farmerId}
                    mitras={mitras}
                  />
                  <IssueItineraryForm bookingId={booking.id} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading bookings…
        </div>
      }
    >
      <BookingOversight />
    </Suspense>
  );
}
