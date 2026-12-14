import { MoneyError, percentOfMinor, toMinorUnits } from "./money";

/**
 * The quote.
 *
 * When a host accepts a request, the platform prices it from the published rate
 * card so the visitor sees an amount immediately, without the host typing figures
 * on a phone. The arithmetic is here, in one place, and it is pure: the same
 * inputs always produce the same quote, and it can be tested without a database.
 *
 * A catalogue price the host has already verified always wins over the rate card,
 * so a host who has set their own price is never undercut by a default.
 */

export type RateUnit = "per_participant" | "per_night" | "per_visitor_day" | "per_booking";

export interface RateCard {
  code: string;
  label: string;
  unit: RateUnit;
  amountInr: number;
}

export interface QuoteLine {
  key: string;
  label: string;
  quantity: number;
  unitAmountMinor: number;
  amountMinor: number;
}

export interface QuoteInput {
  visitors: number;
  nights: number;
  experiences: Array<{ participants: number; cataloguePriceInr?: number | null }>;
  stay: { type: "homestay" | "farm_stay" | "hotel" | "guesthouse"; cataloguePriceInr?: number | null } | null;
  mealDays: number;
  circuit: { cataloguePriceInr?: number | null } | null;
  mitraRequired: boolean;
  rates: RateCard[];
  platformFeePct: number;
}

export interface Quote {
  lines: QuoteLine[];
  totalMinor: number;
  platformFeeMinor: number;
  hostPayoutMinor: number;
}

function rateFor(rates: RateCard[], code: string): number {
  const rate = rates.find((candidate) => candidate.code === code);
  return rate ? rate.amountInr : 0;
}

/**
 * Prices a booking.
 *
 * Only lines that exist are charged: no stay means no stay line, and a meal count
 * of zero means no meal line. The platform fee is taken from the total, and the
 * host receives the remainder — the Mitra and circuit lines are paid to the people
 * who do that work, so they are excluded from the host's payout.
 */
export function computeQuote(input: QuoteInput): Quote {
  const { visitors, nights } = input;

  if (!Number.isInteger(visitors) || visitors < 1) {
    throw new MoneyError("A quote needs at least one visitor.");
  }
  if (!Number.isInteger(nights) || nights < 1) {
    throw new MoneyError("A quote needs at least one night.");
  }

  const lines: QuoteLine[] = [];

  // Experiences
  input.experiences.forEach((experience, index) => {
    const participants = Math.max(1, experience.participants);
    const unitInr =
      experience.cataloguePriceInr && experience.cataloguePriceInr > 0
        ? experience.cataloguePriceInr
        : rateFor(input.rates, "experience.standard");
    if (unitInr <= 0) return;
    lines.push({
      key: `experience-${index}`,
      label: "Farm experience",
      quantity: participants,
      unitAmountMinor: toMinorUnits(unitInr),
      amountMinor: toMinorUnits(unitInr) * participants,
    });
  });

  // Stay
  if (input.stay) {
    const code = input.stay.type === "farm_stay" ? "stay.farm_stay" : "stay.homestay";
    const unitInr =
      input.stay.cataloguePriceInr && input.stay.cataloguePriceInr > 0
        ? input.stay.cataloguePriceInr
        : rateFor(input.rates, code);
    if (unitInr > 0) {
      lines.push({
        key: "stay",
        label: "Stay",
        quantity: nights,
        unitAmountMinor: toMinorUnits(unitInr),
        amountMinor: toMinorUnits(unitInr) * nights,
      });
    }
  }

  // Meals
  if (input.mealDays > 0) {
    const unitInr = rateFor(input.rates, "meal.vegetarian");
    if (unitInr > 0) {
      const quantity = input.mealDays * visitors;
      lines.push({
        key: "meals",
        label: "Meals",
        quantity,
        unitAmountMinor: toMinorUnits(unitInr),
        amountMinor: toMinorUnits(unitInr) * quantity,
      });
    }
  }

  // Circuit coordination, paid to the Mitra who runs it
  if (input.circuit) {
    const unitInr =
      input.circuit.cataloguePriceInr && input.circuit.cataloguePriceInr > 0
        ? input.circuit.cataloguePriceInr
        : rateFor(input.rates, "circuit.micro");
    if (unitInr > 0) {
      lines.push({
        key: "circuit",
        label: "Micro-circuit coordination",
        quantity: 1,
        unitAmountMinor: toMinorUnits(unitInr),
        amountMinor: toMinorUnits(unitInr),
      });
    }
  }

  // Mitra language support, paid to the Mitra
  if (input.mitraRequired) {
    const unitInr = rateFor(input.rates, "mitra.assistance");
    if (unitInr > 0) {
      lines.push({
        key: "mitra",
        label: "Mitra assistance",
        quantity: 1,
        unitAmountMinor: toMinorUnits(unitInr),
        amountMinor: toMinorUnits(unitInr),
      });
    }
  }

  const totalMinor = lines.reduce((sum, line) => sum + line.amountMinor, 0);
  if (totalMinor <= 0) {
    throw new MoneyError(
      "This request has nothing to price. Add an experience or a stay before accepting."
    );
  }

  // The Mitra and circuit lines are not the host's money.
  const passthroughMinor = lines
    .filter((line) => line.key === "mitra" || line.key === "circuit")
    .reduce((sum, line) => sum + line.amountMinor, 0);

  const platformFeeMinor = percentOfMinor(totalMinor, input.platformFeePct);
  const hostPayoutMinor = totalMinor - platformFeeMinor - passthroughMinor;

  if (hostPayoutMinor <= 0) {
    throw new MoneyError("The quote leaves the host with nothing after the platform fee.");
  }

  return { lines, totalMinor, platformFeeMinor, hostPayoutMinor };
}
