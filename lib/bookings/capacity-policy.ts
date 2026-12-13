/**
 * Capacity policy, in one place.
 *
 * The database is the authority: `reserve_booking_capacity()` holds the seats and
 * `assert_village_capacity_configured()` refuses a confirmation without a
 * configured capacity. This module expresses the same rules for the interface, so
 * the form can explain what will happen before a request is sent — and so the
 * rules can be unit tested without a database.
 *
 * The rule that matters most: a missing capacity is *unconfigured*, never
 * unlimited.
 */

export type CapacityReadiness = "configured" | "unconfigured" | "invalid";

export function capacityReadiness(capacity: number | null | undefined): CapacityReadiness {
  if (capacity === null || capacity === undefined) return "unconfigured";
  if (!Number.isFinite(capacity) || capacity <= 0) return "invalid";
  return "configured";
}

/** A booking may only be confirmed once the village has a usable capacity. */
export function canConfirmBooking(capacity: number | null | undefined): boolean {
  return capacityReadiness(capacity) === "configured";
}

export interface NightAvailability {
  capacity: number | null;
  held: number;
  isBlocked: boolean;
}

export type NightVerdict =
  | { ok: true; remaining: number | null }
  | { ok: false; reason: "blocked" | "exceeded" | "unconfigured" };

/**
 * What one night looks like for a request of `visitors`.
 *
 * `remaining: null` is only returned when the night is genuinely uncapped by a
 * per-date override; a null village capacity is reported as unconfigured instead
 * of being read as "unlimited".
 */
export function evaluateNight(
  night: NightAvailability,
  visitors: number,
  villageCapacity: number | null
): NightVerdict {
  if (night.isBlocked) return { ok: false, reason: "blocked" };

  const effective = night.capacity ?? villageCapacity;

  if (capacityReadiness(effective) !== "configured") {
    return { ok: false, reason: "unconfigured" };
  }

  const remaining = Math.max((effective as number) - night.held, 0);
  if (visitors > remaining) {
    return { ok: false, reason: "exceeded" };
  }

  return { ok: true, remaining };
}

/** True when a stay can be requested but not yet confirmed, because capacity is unset. */
export function isAwaitingCapacityConfiguration(
  villageCapacity: number | null,
  nights: readonly { capacity: number | null }[]
): boolean {
  if (capacityReadiness(villageCapacity) === "configured") return false;
  if (nights.length === 0) return false;
  return nights.every((night) => capacityReadiness(night.capacity) !== "configured");
}
