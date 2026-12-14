import { toMinorUnits } from "./money";

/**
 * One split, shown the same way everywhere.
 *
 * The visitor pays once. That money divides into exactly three shares:
 *
 *   host share  +  Mitra share  +  MANVASAM fee  =  what the visitor pays
 *
 * Every screen that shows money — the visitor's breakdown, the host's earnings
 * card, the printable slip, the administrator's queue — calls this, so no two
 * screens can disagree. Before this, the slip derived the fee as total minus host
 * share, which silently counted the Mitra's fee as platform income: the host saw
 * ₹832 where the visitor saw ₹432.
 */

export interface SplitInput {
  totalInr: number;
  hostInr: number;
  mitraInr: number;
  platformFeeInr: number;
}

export interface SplitLine {
  key: "host" | "mitra" | "platformFee";
  label: string;
  amountInr: number;
  /** Who the money actually reaches, in plain words. */
  note: string;
}

export interface PaymentSplit {
  totalInr: number;
  lines: SplitLine[];
  /** True when the three shares add up to the total, to the paisa. */
  balanced: boolean;
  /** Total minus the three shares: non-zero means the record is wrong. */
  differenceInr: number;
  /** Only the host's own money, for the host's earnings view. */
  hostInr: number;
}

const EPSILON_MINOR = 1;

export function paymentSplit(input: SplitInput): PaymentSplit {
  const totalMinor = toMinorUnits(input.totalInr.toFixed(2));
  const hostMinor = toMinorUnits(input.hostInr.toFixed(2));
  const mitraMinor = toMinorUnits(input.mitraInr.toFixed(2));
  const feeMinor = toMinorUnits(input.platformFeeInr.toFixed(2));

  const lines: SplitLine[] = [
    {
      key: "host",
      label: "Host share",
      amountInr: hostMinor / 100,
      note: "Paid to the farming household, half on payment and half after the visit.",
    },
  ];

  if (mitraMinor > 0) {
    lines.push({
      key: "mitra",
      label: "Mitra assistance",
      amountInr: mitraMinor / 100,
      note: "Paid to the local Mitra who guided the visit, not to the host.",
    });
  }

  lines.push({
    key: "platformFee",
    label: "MANVASAM platform fee",
    amountInr: feeMinor / 100,
    note: "Keeps the platform, the records and the field support running.",
  });

  const differenceMinor = totalMinor - (hostMinor + mitraMinor + feeMinor);

  return {
    totalInr: totalMinor / 100,
    lines,
    balanced: Math.abs(differenceMinor) < EPSILON_MINOR,
    differenceInr: differenceMinor / 100,
    hostInr: hostMinor / 100,
  };
}

/**
 * The split for a stored booking row.
 *
 * `accommodation_allocation_inr` is deliberately ignored: an earlier quote wrote
 * the stay into it as well as inside the host share, so counting it again would
 * show a breakdown that adds up to more than the visitor pays.
 */
export function splitFromBookingRow(row: {
  total_amount_inr: number | string;
  farmer_allocation_inr: number | string;
  mitra_allocation_inr: number | string;
  platform_fee_inr: number | string;
}): PaymentSplit {
  return paymentSplit({
    totalInr: Number(row.total_amount_inr),
    hostInr: Number(row.farmer_allocation_inr),
    mitraInr: Number(row.mitra_allocation_inr),
    platformFeeInr: Number(row.platform_fee_inr),
  });
}
