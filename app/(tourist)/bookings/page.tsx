import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { listVisibleBookings } from "@/features/bookings/repository";

async function MyTrips() {
  await connection();
  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    "/bookings"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const bookings = await listVisibleBookings();
  const mine = bookings.filter(
    (booking) => booking.touristUserId === ctx.userId
  );

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-serif text-3xl font-bold text-foreground">
        {t.tourist.list.title}
      </h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.tourist.list.subtitle}</p>

      {mine.length === 0 ? (
        <div className="space-y-4">
          <Alert variant="info">{t.tourist.list.empty}</Alert>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            {t.tourist.list.browse}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {mine.map((booking) => (
            <Card key={booking.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{booking.bookingReference}</CardTitle>
                  <Badge
                    variant={
                      booking.status === "cancelled"
                        ? "neutral"
                        : booking.status === "awaiting_host_response"
                          ? "gold"
                          : "forest"
                    }
                  >
                    {booking.status.replace(/_/g, " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>
                  {formatLocalizedDate(booking.arrivalDate, locale)} →{" "}
                  {formatLocalizedDate(booking.departureDate, locale)} ·{" "}
                  {booking.visitorCount} {t.tourist.book.visitors.toLowerCase()}
                </p>
                <Link
                  href={`/bookings/${booking.bookingReference}`}
                  className="mt-2 inline-block text-xs font-semibold text-forest hover:underline"
                >
                  {t.tourist.detail.title} →
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-sm text-muted-foreground">
          Loading your trips…
        </div>
      }
    >
      <MyTrips />
    </Suspense>
  );
}
