/**
 * Money in integer minor units.
 *
 * Every financial value in the payment layer is an integer number of paise. No
 * floating-point arithmetic is used for money: a rupee amount arrives as a
 * decimal string or number, is converted once, and every later operation is
 * integer addition, subtraction and multiplication with an explicit rounding rule.
 */

export const CURRENCY = "INR" as const;
export const MINOR_UNITS_PER_UNIT = 100;

export class MoneyError extends Error {}

/**
 * Converts a rupee amount (`"8500.00"`, `8500`, `8500.5`) to paise.
 *
 * Parsed as a decimal string rather than multiplied as a float, so `19.99`
 * becomes exactly 1999 and never 1998.9999.
 */
export function toMinorUnits(amount: string | number): number {
  const raw = typeof amount === "number" ? amount.toString() : amount.trim();

  if (!/^-?\d+(\.\d{1,2})?$/.test(raw)) {
    throw new MoneyError(`Amount "${raw}" is not a valid rupee value with at most 2 decimals.`);
  }

  const negative = raw.startsWith("-");
  const [whole, fraction = ""] = (negative ? raw.slice(1) : raw).split(".");
  const padded = `${fraction}00`.slice(0, 2);
  const minor = Number(whole) * MINOR_UNITS_PER_UNIT + Number(padded);

  if (!Number.isSafeInteger(minor)) {
    throw new MoneyError(`Amount "${raw}" is too large to represent exactly.`);
  }

  return negative ? -minor : minor;
}

/** Paise back to a rupee number, for display only. */
export function fromMinorUnits(minor: number): number {
  return minor / MINOR_UNITS_PER_UNIT;
}

/** `123456` → `"₹1,234.56"`. Display helper; never used in calculations. */
export function formatMinorUnits(minor: number): string {
  const negative = minor < 0;
  const value = Math.abs(minor);
  const whole = Math.floor(value / MINOR_UNITS_PER_UNIT);
  const paise = String(value % MINOR_UNITS_PER_UNIT).padStart(2, "0");
  const grouped = whole.toLocaleString("en-IN");
  return `${negative ? "−" : ""}₹${grouped}.${paise}`;
}

/** A percentage of an amount, rounded to the nearest paisa. */
export function percentOfMinor(minor: number, percent: number): number {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new MoneyError(`Percentage ${percent} is outside 0–100.`);
  }
  return Math.round((minor * percent) / 100);
}
