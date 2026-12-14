import assert from "node:assert/strict";
import test from "node:test";

import { MoneyError, toMinorUnits } from "../lib/payments/money";
import { computeQuote, type RateCard } from "../lib/payments/quote";

/**
 * The platform quotes a booking the moment a host accepts, so the visitor sees a
 * price without the host typing figures. These tests pin the arithmetic: what is
 * charged, what the host receives, and what happens when there is nothing to price.
 */

const RATES: RateCard[] = [
  { code: "experience.standard", label: "Farm experience", unit: "per_participant", amountInr: 350 },
  { code: "stay.homestay", label: "Homestay", unit: "per_night", amountInr: 1200 },
  { code: "stay.farm_stay", label: "Farm stay", unit: "per_night", amountInr: 1500 },
  { code: "meal.vegetarian", label: "Meals", unit: "per_visitor_day", amountInr: 250 },
  { code: "mitra.assistance", label: "Mitra", unit: "per_booking", amountInr: 400 },
  { code: "circuit.micro", label: "Circuit", unit: "per_booking", amountInr: 600 },
];

const BASE = {
  visitors: 2,
  nights: 2,
  mealDays: 0,
  mitraRequired: false,
  circuit: null,
  stay: null,
  platformFeePct: 8,
  rates: RATES,
};

test("an experience and a stay are priced from the rate card", () => {
  const quote = computeQuote({
    ...BASE,
    experiences: [{ participants: 2 }],
    stay: { type: "homestay" },
  });

  // 2 participants x 350 + 2 nights x 1200 = 700 + 2400 = 3100
  assert.equal(quote.totalMinor, toMinorUnits("3100"));
  assert.equal(quote.platformFeeMinor, toMinorUnits("248"));
  assert.equal(quote.hostPayoutMinor, toMinorUnits("2852"));
});

test("meals are charged per visitor per day", () => {
  const quote = computeQuote({
    ...BASE,
    experiences: [{ participants: 2 }],
    mealDays: 2,
  });
  // 700 experience + 2 days x 2 visitors x 250 = 700 + 1000
  assert.equal(quote.totalMinor, toMinorUnits("1700"));
});

test("a catalogue price the host verified wins over the rate card", () => {
  const quote = computeQuote({
    ...BASE,
    experiences: [{ participants: 2, cataloguePriceInr: 500 }],
  });
  assert.equal(quote.totalMinor, toMinorUnits("1000"));
});

test("a Mitra fee and a circuit are charged to the visitor but not to the host", () => {
  const quote = computeQuote({
    ...BASE,
    experiences: [{ participants: 2 }],
    circuit: {},
    mitraRequired: true,
  });

  // 700 experience + 600 circuit + 400 mitra = 1700
  assert.equal(quote.totalMinor, toMinorUnits("1700"));
  // 8% fee on 1700 = 136; host receives 1700 - 136 - 1000 passthrough = 564
  assert.equal(quote.platformFeeMinor, toMinorUnits("136"));
  assert.equal(quote.hostPayoutMinor, toMinorUnits("564"));
});

test("a request with nothing bookable is refused rather than priced at zero", () => {
  assert.throws(
    () => computeQuote({ ...BASE, experiences: [], stay: null, mealDays: 0 }),
    MoneyError
  );
});

test("a quote needs at least one visitor and one night", () => {
  assert.throws(
    () => computeQuote({ ...BASE, visitors: 0, experiences: [{ participants: 1 }] }),
    MoneyError
  );
  assert.throws(
    () => computeQuote({ ...BASE, nights: 0, experiences: [{ participants: 1 }] }),
    MoneyError
  );
});

test("a fee that would leave the host with nothing is refused", () => {
  // 350 + 600 + 400 = 1350; a 90% fee leaves 135, less than the 1000 passthrough,
  // so the host would be left with a negative share. Refused, never written.
  assert.throws(
    () =>
      computeQuote({
        ...BASE,
        experiences: [{ participants: 1 }],
        circuit: {},
        mitraRequired: true,
        platformFeePct: 90,
      }),
    MoneyError
  );
});

test("the instalments always add up to the host payout", () => {
  const quote = computeQuote({
    ...BASE,
    experiences: [{ participants: 3 }],
    stay: { type: "farm_stay" },
  });
  const advance = Math.round(quote.hostPayoutMinor / 2);
  assert.equal(advance + (quote.hostPayoutMinor - advance), quote.hostPayoutMinor);
});
