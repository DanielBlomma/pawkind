/**
 * The amount rules of the simulated donation flow. All amounts are in MYR.
 * The limits are a proposal until Daniel decides them.
 */
export const presetAmounts = [20, 50, 100] as const;
export const minAmount = 5;
export const maxAmount = 10_000;

export type AmountError = "required" | "format" | "min" | "max";

export type AmountResult = { amount: number } | { error: AmountError };

/** Digits with 0 to 2 decimals, after an optional "RM" prefix. For example "20", "25.5", "RM 25.50". */
const amountPattern = /^(?:rm\s*)?(\d+(?:\.\d{1,2})?)$/i;

/** Reads an amount that the donor typed, or that came in the URL. */
export function parseAmount(text: string | undefined): AmountResult {
  const value = (text ?? "").trim();
  if (value === "") return { error: "required" };
  const match = amountPattern.exec(value);
  if (!match) return { error: "format" };
  const amount = Number(match[1]);
  if (amount < minAmount) return { error: "min" };
  if (amount > maxAmount) return { error: "max" };
  return { amount };
}
