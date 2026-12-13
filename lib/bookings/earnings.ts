import type { Booking, BookingStatus } from "@/types/domain";

/** Statuses where the visit is over and the host share is no longer provisional. */
const COMPLETED_STATUSES: readonly BookingStatus[] = [
  "completed",
  "settlement_pending",
  "settled",
];

/** Statuses that never produce a payout. */
const VOID_STATUSES: readonly BookingStatus[] = ["cancelled", "disputed"];

export interface EarningsLine {
  bookingReference: string;
  arrivalDate: string;
  status: BookingStatus;
  visitorCount: number;
  /** The host's own share plus the meals they provide. */
  hostShareInr: number;
  mealShareInr: number;
  totalInr: number;
}

export interface EarningsSummary {
  lines: EarningsLine[];
  /** Everything recorded against the host, whatever its stage. */
  recordedInr: number;
  /** Completed or settled: the money the host can count on. */
  completedInr: number;
  /** Still in flight. */
  pendingInr: number;
  /** Cancelled or disputed: shown, never counted. */
  voidInr: number;
}

/**
 * Adds up the stored allocation columns. Nothing is recalculated from prices or
 * percentages: if the record is wrong, the total is wrong and visible, which is
 * the point of a transparent breakdown.
 */
export function summariseEarnings(bookings: readonly Booking[]): EarningsSummary {
  const lines: EarningsLine[] = [];
  let completedInr = 0;
  let pendingInr = 0;
  let voidInr = 0;

  for (const booking of bookings) {
    const hostShareInr = booking.farmerAllocationInr;
    const mealShareInr = booking.mealAllocationInr;
    const totalInr = hostShareInr + mealShareInr;

    lines.push({
      bookingReference: booking.bookingReference,
      arrivalDate: booking.arrivalDate,
      status: booking.status,
      visitorCount: booking.visitorCount,
      hostShareInr,
      mealShareInr,
      totalInr,
    });

    if (VOID_STATUSES.includes(booking.status)) {
      voidInr += totalInr;
    } else if (COMPLETED_STATUSES.includes(booking.status)) {
      completedInr += totalInr;
    } else {
      pendingInr += totalInr;
    }
  }

  lines.sort((a, b) => (a.arrivalDate < b.arrivalDate ? 1 : -1));

  return {
    lines,
    recordedInr: completedInr + pendingInr + voidInr,
    completedInr,
    pendingInr,
    voidInr,
  };
}

export function countAwaitingHostDecision(
  bookings: readonly Booking[]
): number {
  return bookings.filter((booking) => booking.status === "awaiting_host_response")
    .length;
}

export function countUpcomingConfirmed(bookings: readonly Booking[], today: string): number {
  return bookings.filter(
    (booking) =>
      ["confirmed", "payment_pending", "partially_paid", "in_progress"].includes(
        booking.status
      ) && booking.arrivalDate >= today
  ).length;
}
