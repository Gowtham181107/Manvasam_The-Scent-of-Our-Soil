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
  totalInr?: number | string | null;
  hostInr?: number | string | null;
  mitraInr?: number | string | null;
  platformFeeInr?: number | string | null;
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

/**
 * Rupees to paise, never throwing.
 *
 * This runs while a page is being rendered. A malformed or missing amount used to
 * reach `toMinorUnits`, which throws, and the whole booking page fell over into the
 * error screen. A bad figure should show as a visible mismatch on one line, not
 * take the page down.
 */
function safeMinor(amount: number | string | null | undefined): number {
  if (amount === null || amount === undefined) return 0;
  const value = typeof amount === "number" ? amount : Number(amount);
  if (!Number.isFinite(value)) return 0;
  try {
    return toMinorUnits(value.toFixed(2));
  } catch {
    return 0;
  }
}

export function paymentSplit(input: SplitInput): PaymentSplit {
  const totalMinor = safeMinor(input.totalInr);
  const hostMinor = safeMinor(input.hostInr);
  const mitraMinor = safeMinor(input.mitraInr);
  const feeMinor = safeMinor(input.platformFeeInr);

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
  total_amount_inr: number | string | null;
  farmer_allocation_inr: number | string | null;
  mitra_allocation_inr: number | string | null;
  platform_fee_inr: number | string | null;
}): PaymentSplit {
  return paymentSplit({
    totalInr: Number(row.total_amount_inr ?? 0),
    hostInr: Number(row.farmer_allocation_inr ?? 0),
    mitraInr: Number(row.mitra_allocation_inr ?? 0),
    platformFeeInr: Number(row.platform_fee_inr ?? 0),
  });
}
