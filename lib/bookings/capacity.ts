import type { CapacitySnapshot } from "@/types/domain";

/** Inclusive-exclusive night list for a stay: arrival up to the night before departure. */
export function stayNights(arrivalDate: string, departureDate: string): string[] {
  const start = new Date(`${arrivalDate}T00:00:00Z`);
  const end = new Date(`${departureDate}T00:00:00Z`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return [];
  }

  const nights: string[] = [];
  for (
    let cursor = start;
    cursor < end;
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000)
  ) {
    nights.push(cursor.toISOString().slice(0, 10));
    if (nights.length > 365) break;
  }
  return nights;
}

export interface CapacityInput {
  capacity: number | null;
  heldByDate: Record<string, number>;
  blockedDates: readonly string[];
  dateOverrides?: Record<string, number | null>;
}

/**
 * Nightly seat picture for a stay. This is presentation and pre-flight only:
 * the database reservation in reserve_booking_capacity() is what actually
 * decides, under a row lock, whether a request is accepted.
 */
export function buildCapacitySnapshots(
  nights: readonly string[],
  { capacity, heldByDate, blockedDates, dateOverrides = {} }: CapacityInput
): CapacitySnapshot[] {
  return nights.map((holdDate) => {
    const override = dateOverrides[holdDate];
    const effective =
      override !== undefined && override !== null
        ? capacity === null
          ? override
          : Math.min(capacity, override)
        : capacity;

    const held = heldByDate[holdDate] ?? 0;

    return {
      holdDate,
      capacity: effective,
      held,
      remaining: effective === null ? null : Math.max(effective - held, 0),
      isBlocked: blockedDates.includes(holdDate),
    };
  });
}

/** True when every night of the stay can take `visitors` more people. */
export function fitsWithinCapacity(
  snapshots: readonly CapacitySnapshot[],
  visitors: number
): { fits: boolean; blockingDate?: string } {
  for (const snapshot of snapshots) {
    if (snapshot.isBlocked) {
      return { fits: false, blockingDate: snapshot.holdDate };
    }
    if (snapshot.remaining !== null && snapshot.remaining < visitors) {
      return { fits: false, blockingDate: snapshot.holdDate };
    }
  }
  return { fits: true };
}

/**
 * Integrity check for a stored booking breakdown. The allocation columns are
 * written by the server only; this verifies that what we are about to display
 * actually adds up rather than silently trusting it.
 */
export interface BookingBreakdownInput {
  totalAmountInr: number;
  farmerAllocationInr: number;
  accommodationAllocationInr: number;
  mitraAllocationInr: number;
  transportAllocationInr: number;
  mealAllocationInr: number;
  platformFeeInr: number;
}

export interface BookingBreakdownLine {
  key: keyof Omit<BookingBreakdownInput, "totalAmountInr">;
  amountInr: number;
}

export function buildBreakdown(
  booking: BookingBreakdownInput
): { lines: BookingBreakdownLine[]; sumInr: number; balanced: boolean } {
  const lines: BookingBreakdownLine[] = [
    { key: "farmerAllocationInr", amountInr: booking.farmerAllocationInr },
    { key: "accommodationAllocationInr", amountInr: booking.accommodationAllocationInr },
    { key: "mitraAllocationInr", amountInr: booking.mitraAllocationInr },
    { key: "transportAllocationInr", amountInr: booking.transportAllocationInr },
    { key: "mealAllocationInr", amountInr: booking.mealAllocationInr },
    { key: "platformFeeInr", amountInr: booking.platformFeeInr },
  ];

  const sumInr = lines.reduce((sum, line) => sum + line.amountInr, 0);

  return {
    lines,
    sumInr,
    balanced: Math.abs(sumInr - booking.totalAmountInr) < 0.01,
  };
}
