/** The amount rules of the simulated donation flow. All amounts are in MYR. */
export const presetAmounts = [20, 50, 100] as const;

/**
 * The smallest and the largest amount of one simulated donation.
 * A product decision of Daniel (2026-12-16), which he can change later. Change the limits only here.
 * The amount that the campaign still needs is not a limit.
 */
export const amountLimits = { min: 5, max: 10_000 } as const;

/** "comma" is a comma in a wrong place or as a decimal mark, for example "25,50". */
export type AmountError = "required" | "format" | "comma" | "min" | "max";

export type AmountResult = { amount: number } | { error: AmountError };

const prefix = /^rm\s*/i;
/**
 * Digits with 0 to 2 decimals. A comma is allowed only between groups of three digits (en-MY and ms-MY),
 * for example "20", "25.5", "1,000" or "10,000.00". Daniel decided the comma rules (choice A).
 */
const amountPattern = /^(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/;
const plainNumber = /^\d+(?:\.\d{1,2})?$/;

/** Reads an amount that the donor typed, or that came in the URL. Other limits are for other amounts, for example a funding target. */
export function parseAmount(text: string | undefined, limits: { min: number; max: number } = amountLimits): AmountResult {
  const value = (text ?? "").trim().replace(prefix, "");
  if (value === "") return { error: "required" };
  if (!amountPattern.test(value)) {
    // A number with a comma in a wrong place gets its own error, so the donor knows what to change.
    const commaOnly = value.includes(",") && plainNumber.test(value.replaceAll(",", ""));
    return { error: commaOnly ? "comma" : "format" };
  }
  const amount = Number(value.replaceAll(",", ""));
  if (amount < limits.min) return { error: "min" };
  if (amount > limits.max) return { error: "max" };
  return { amount };
}
