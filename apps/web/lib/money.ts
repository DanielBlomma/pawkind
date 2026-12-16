import type { Locale } from "../i18n/routing";

/**
 * Formats an amount in Malaysian ringgit, for example "RM 20" or "RM 1,234.50".
 * The region MY is necessary: Intl gives "MYR 20.00" for the plain locale "en".
 */
export function formatMoney(amount: number, locale: Locale): string {
  return new Intl.NumberFormat(`${locale}-MY`, {
    style: "currency",
    currency: "MYR",
    trailingZeroDisplay: "stripIfInteger",
  }).format(amount);
}
