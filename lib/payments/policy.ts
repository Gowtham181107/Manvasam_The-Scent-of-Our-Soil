import { MoneyError, percentOfMinor } from "./money";

/**
 * The money rules, in one place.
 *
 * A payment has three parties: the tourist pays the confirmed total, the platform
 * keeps a disclosed fee, and the farmer is owed the rest. The farmer's payout is
 * then split into two instalments that must add up to exactly the payout — no
 * paisa may be lost or invented by rounding.
 *
 * These functions are pure so the rules can be tested without a database, and so
 * the server action and the ledger can never disagree.
 */

export interface PaymentPolicy {
  platformFeePct: number;
  farmerAdvancePct: number;
  farmerFinalPct: number;
  disputeWindowHours: number;
}

export const DEFAULT_POLICY: PaymentPolicy = {
  platformFeePct: 8,
  farmerAdvancePct: 50,
  farmerFinalPct: 50,
  disputeWindowHours: 72,
};

export function validatePolicy(policy: PaymentPolicy): PaymentPolicy {
  const { platformFeePct, farmerAdvancePct, farmerFinalPct } = policy;

  if (!Number.isFinite(platformFeePct) || platformFeePct < 0 || platformFeePct >= 100) {
    throw new MoneyError(`Platform fee ${platformFeePct}% is not a usable rate.`);
  }
  if (
    !Number.isFinite(farmerAdvancePct) ||
    !Number.isFinite(farmerFinalPct) ||
    farmerAdvancePct < 0 ||
    farmerFinalPct < 0
  ) {
    throw new MoneyError("Farmer instalment percentages must be zero or positive.");
  }
  if (Math.round((farmerAdvancePct + farmerFinalPct) * 100) !== 10_000) {
    throw new MoneyError(
      `Farmer instalments must total 100%, got ${farmerAdvancePct}% + ${farmerFinalPct}%.`
    );
  }
  if (!Number.isInteger(policy.disputeWindowHours) || policy.disputeWindowHours < 0) {
    throw new MoneyError("Dispute window must be a whole number of hours.");
  }

  return policy;
}

export interface PaymentBreakdown {
  /** What the tourist pays, in paise. */
  touristTotalMinor: number;
  /** The disclosed platform fee, in paise. */
  platformFeeMinor: number;
  /** What the farmer is owed in total, in paise. */
  farmerPayoutMinor: number;
  /** First instalment, released when the payment is verified. */
  farmerAdvanceMinor: number;
  /** Second instalment, released after visit completion. */
  farmerFinalMinor: number;
}

/**
 * Builds the full breakdown for a confirmed booking.
 *
 * `farmerAllocationMinor` is used when the booking already records an agreed
 * farmer share; otherwise the farmer receives the total minus the platform fee.
 * Either way the farmer's payout can never exceed what the tourist paid, and the
 * two instalments always sum to it exactly.
 */
export function buildPaymentBreakdown(input: {
  touristTotalMinor: number;
  farmerAllocationMinor?: number | null;
  policy: PaymentPolicy;
}): PaymentBreakdown {
  const { touristTotalMinor, policy } = input;

  if (!Number.isInteger(touristTotalMinor) || touristTotalMinor <= 0) {
    throw new MoneyError("A payment must be a positive whole number of paise.");
  }

  const validated = validatePolicy(policy);
  const platformFeeMinor = percentOfMinor(touristTotalMinor, validated.platformFeePct);

  const agreed =
    input.farmerAllocationMinor && input.farmerAllocationMinor > 0
      ? input.farmerAllocationMinor
      : touristTotalMinor - platformFeeMinor;

  if (agreed <= 0) {
    throw new MoneyError("The farmer payout would be zero or negative for this booking.");
  }
  if (agreed > touristTotalMinor) {
    throw new MoneyError(
      "The farmer payout cannot exceed what the tourist pays."
    );
  }

  // The advance is rounded; the final instalment takes the remainder, so the two
  // always sum to the payout exactly.
  const farmerAdvanceMinor = percentOfMinor(agreed, validated.farmerAdvancePct);
  const farmerFinalMinor = agreed - farmerAdvanceMinor;

  return {
    touristTotalMinor,
    platformFeeMinor,
    farmerPayoutMinor: agreed,
    farmerAdvanceMinor,
    farmerFinalMinor,
  };
}
