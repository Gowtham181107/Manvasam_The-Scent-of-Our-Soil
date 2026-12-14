export const dynamic = "force-dynamic";

import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR, formatLocalizedDate } from "@/lib/i18n/format";
import { buildItinerary, itineraryIsFullyVerified } from "@/lib/bookings/itinerary";
import { buildStatusTimeline, isStoppedStatus } from "@/lib/bookings/status-machine";
import { CompletionForms, StartPaymentForm } from "@/features/payments/PaymentForms";
import { findOrderForBooking } from "@/features/payments/repository";
import { formatMinorUnits } from "@/lib/payments/money";
import {
  getBookingDetail,
  getBookingFinancials,
  getIssuedItinerary,
} from "@/features/bookings/repository";
import { CancelBookingForm } from "@/features/bookings/BookingRequestForm";
import { GrievanceForm, ReviewForm } from "@/features/feedback/FeedbackForms";
import { hasReviewForBooking } from "@/features/feedback/repository";
import { listNotifications } from "@/features/notifications/repository";
import { getVillageBookingOptions } from "@/features/tourist/repository";

async function BookingDetail({ reference }: { reference: string }) {
  await connection();
  const ctx = await requirePortalRole(
    ["tourist", "farmer", "host", "field_admin", "super_admin"],
    `/bookings/${reference}`
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const detail = await getBookingDetail(reference);

  // RLS already hides other people's bookings; this also stops a host or Mitra
  // from seeing a booking here as if it were their own trip.
  if (!detail || detail.booking.touristUserId !== ctx.userId) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-16">
        <Alert variant="warning">{t.tourist.detail.notFound}</Alert>
        <Link href="/bookings" className="mt-4 inline-block text-sm text-forest hover:underline">
          {t.tourist.detail.backToList}
        </Link>
      </main>
    );
  }

  const { booking } = detail;
  const paymentOrder = await findOrderForBooking(booking.id).catch(() => null);
  const options = await getVillageBookingOptions(booking.villageId);
  const notifications = await listNotifications(10);
  const reviewed = await hasReviewForBooking(booking.id);
  const finished = ["completed", "settlement_pending", "settled"].includes(booking.status);

  const issued = await getIssuedItinerary(booking.id);

  const itinerary = buildItinerary({
    circuit: options.circuit
      ? {
          morningPlan: options.circuit.morningPlan,
          afternoonPlan: options.circuit.afternoonPlan,
          eveningPlan: options.circuit.eveningPlan,
          nightPlan: options.circuit.nightPlan,
          verificationStatus: options.circuit.verificationStatus,
        }
      : null,
    experiences: detail.experiences,
    attractions: options.attractions,
    hasStay: booking.accommodationId !== null,
  });

  const timeline = buildStatusTimeline(booking.status);
  const financials = getBookingFinancials(booking);
  const stopped = isStoppedStatus(booking.status);

  const slotLabel: Record<string, string> = {
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    night: "Night",
  };

  return (
    <main className="editorial-shell w-full max-w-3xl flex-1 py-10">
      <Link
        href="/bookings"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-terracotta-deep transition-colors hover:text-terracotta"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t.tourist.detail.backToList}
      </Link>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-outline/25 pb-4">
        <div>
          <p className="font-label text-terracotta-deep">{t.tourist.detail.title}</p>
          <h1 className="mt-1 font-mono text-[1.5rem] leading-tight tracking-[0.02em] text-foreground">
            {booking.bookingReference}
          </h1>
        </div>
        <Badge variant={stopped ? "neutral" : "forest"}>
          {booking.status.replace(/_/g, " ")}
        </Badge>
      </div>

      <p className="mb-6 text-[13px] text-muted-foreground">
        {formatLocalizedDate(booking.arrivalDate, locale)} →{" "}
        {formatLocalizedDate(booking.departureDate, locale)} · {booking.visitorCount}{" "}
        {t.tourist.book.visitors.toLowerCase()}
      </p>

      {paymentOrder ? (
        <div className="mb-6 rounded-[2px] border border-outline/25 bg-surface-elevated p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-label text-muted-foreground">
                {paymentOrder.status === "paid" ? "Payment received" : "Payment due"}
              </p>
              <p className="mt-1 font-mono text-lg text-foreground">
                {formatMinorUnits(paymentOrder.amountMinor)}
              </p>
            </div>
            {paymentOrder.status === "paid" ? (
              <p className="text-[11px] font-semibold text-forest">
                Paid · {paymentOrder.reference}
              </p>
            ) : (
              <StartPaymentForm bookingId={booking.id} />
            )}
          </div>
        </div>
      ) : booking.totalAmountInr > 0 &&
        ["confirmed", "payment_pending", "partially_paid"].includes(booking.status) ? (
        <div className="mb-6 rounded-[2px] border border-outline/25 bg-surface-elevated p-4">
          <p className="font-label text-muted-foreground">Payment due</p>
          <p className="mt-1 mb-1 font-mono text-lg text-foreground">
            {formatLocalizedCurrencyINR(booking.totalAmountInr, locale)}
          </p>
          <p className="mb-3 text-[11px] leading-5 text-muted-foreground">
            Your host accepted and the platform priced the visit. The breakdown is on
            the payment slip.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <StartPaymentForm bookingId={booking.id} />
            <Link
              href={`/bookings/${booking.bookingReference}/slip`}
              className="text-[11px] font-semibold text-terracotta-deep underline decoration-gold underline-offset-4"
            >
              View payment slip
            </Link>
          </div>
        </div>
      ) : null}

      {booking.holdExpiresAt && booking.status === "awaiting_host_response" ? (
        <p className="mb-6 text-xs text-muted-foreground">
          {t.tourist.detail.expiresOn}: {formatLocalizedDate(booking.holdExpiresAt, locale)}
        </p>
      ) : null}

      {booking.status === "completed" && !booking.disputeOpenedAt ? (
        <CompletionForms bookingId={booking.id} />
      ) : null}

      {booking.disputeOpenedAt ? (
        <Alert variant="warning" className="mb-6">
          An issue was raised on this booking. Settlement is paused while an
          administrator reviews it.
        </Alert>
      ) : null}

      {stopped ? (
        <Alert variant="warning" className="mb-6">
          {booking.status === "cancelled" ? t.tourist.detail.cancel : booking.status}
        </Alert>
      ) : null}

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.tourist.detail.timeline}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm">
              {timeline.map((step) => (
                <li key={step.status} className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className={
                      step.state === "done"
                        ? "h-2 w-2 rounded-full bg-forest"
                        : step.state === "current"
                          ? "h-2 w-2 rounded-full bg-terracotta"
                          : "h-2 w-2 rounded-full bg-border"
                    }
                  />
                  <span
                    className={
                      step.state === "current"
                        ? "font-semibold text-foreground"
                        : "text-muted-foreground"
                    }
                  >
                    {step.status.replace(/_/g, " ")}
                  </span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {issued.length > 0 ? t.admin.itinerary.issuedNote : t.tourist.detail.itinerary}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {(issued.length > 0
              ? issued.map((item) => ({
                  slot: item.slot,
                  title: item.title,
                  detail: item.detail,
                  isVerified: item.isVerified,
                }))
              : itinerary
            ).map((stop) => (
              <div key={stop.slot} className="border-b border-border pb-2 last:border-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {slotLabel[stop.slot]}
                </p>
                <p className="font-medium text-foreground">{stop.title}</p>
                {stop.detail ? (
                  <p className="text-xs text-muted-foreground">{stop.detail}</p>
                ) : null}
                {!stop.isVerified ? (
                  <p className="text-xs text-terracotta-deep">{t.tourist.detail.pending}</p>
                ) : null}
              </div>
            ))}
            {!itineraryIsFullyVerified(itinerary) ? (
              <p className="text-xs text-muted-foreground">{t.tourist.book.priceNote}</p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.tourist.detail.selection}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            {detail.experiences.length === 0 && detail.food.length === 0 ? (
              <p>—</p>
            ) : null}
            {detail.experiences.map((experience) => (
              <p key={experience.titleEn}>
                {experience.titleEn} · {experience.participantCount}
              </p>
            ))}
            {detail.food.map((meal) => (
              <p key={meal.name}>
                {meal.name} · ×{meal.mealCount}
              </p>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.tourist.detail.breakdown}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <p className="mb-2 flex justify-between gap-4 font-semibold">
              <span>{t.tourist.detail.youPay}</span>
              <span>{formatLocalizedCurrencyINR(financials.totalInr, locale)}</span>
            </p>
            <ul className="space-y-2 border-t border-border pt-2">
              {financials.lines.map((line) => (
                <li key={line.key} className="flex justify-between gap-4">
                  <span className="text-muted-foreground">{line.label}</span>
                  <span className="font-medium text-foreground">
                    {formatLocalizedCurrencyINR(line.amountInr, locale)}
                  </span>
                </li>
              ))}
            </ul>
            {financials.balanced ? null : (
              <p className="mt-2 text-[11px] font-semibold text-terracotta-deep">
                {t.tourist.detail.unbalanced}
              </p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">{t.tourist.detail.pending}</p>
            <Alert variant="info" className="mt-3">
              {t.tourist.detail.sandboxNote}
            </Alert>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.tourist.detail.mitra}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {detail.mitraAssigned
              ? t.tourist.detail.mitraAssigned
              : t.tourist.detail.mitraPending}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.tourist.detail.notifications}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {notifications.length === 0 ? (
              <p className="text-muted-foreground">{t.tourist.detail.noNotifications}</p>
            ) : (
              notifications
                .filter((note) => note.bookingId === booking.id)
                .map((note) => (
                  <div key={note.id} className="border-b border-border pb-2 last:border-0">
                    <p className="font-medium text-foreground">{note.title}</p>
                    <p className="text-muted-foreground">{note.body}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatLocalizedDate(note.createdAt, locale)}
                    </p>
                  </div>
                ))
            )}
          </CardContent>
        </Card>

        {finished ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t.feedback.reviewHeading}</CardTitle>
            </CardHeader>
            <CardContent>
              {reviewed ? (
                <p className="text-sm text-muted-foreground">{t.feedback.reviewed}</p>
              ) : (
                <ReviewForm bookingReference={booking.bookingReference} />
              )}
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.feedback.grievanceHeading}</CardTitle>
          </CardHeader>
          <CardContent>
            <GrievanceForm bookingReference={booking.bookingReference} />
          </CardContent>
        </Card>

        {!stopped ? <CancelBookingForm bookingReference={booking.bookingReference} /> : null}
      </div>
    </main>
  );
}

export default function Page({ params }: { params: Promise<{ reference: string }> }) {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="BOOKING" rows={2} />
      }
    >
      <BookingDetailRoute params={params} />
    </Suspense>
  );
}

async function BookingDetailRoute({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <BookingDetail reference={reference} />;
}
