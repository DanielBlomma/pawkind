import { readFileSync } from "node:fs";
import path from "node:path";

import { formatMoney } from "../../../apps/web/lib/money";

export type Locale = "en" | "ms";

/** The message file of the locale, read at run time. */
export const messages = (locale: Locale) =>
  JSON.parse(readFileSync(path.join(import.meta.dirname, `../../../apps/web/messages/${locale}.json`), "utf8"));

/** Puts the values into the {key} places of a message. */
export const fill = (template: string, values: Record<string, string>) =>
  Object.entries(values).reduce((text, [key, value]) => text.replace(`{${key}}`, value), template);

const percentOf = (locale: Locale, raised: number, target: number) =>
  new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(raised / target);

/** The progress text of a campaign, as the campaign page shows it. */
export function progressText(locale: Locale, raised: number, target: number) {
  const percent = percentOf(locale, raised, target);
  return fill(messages(locale).Campaign.progress, {
    raised: formatMoney(raised, locale),
    target: formatMoney(target, locale),
    percent,
  });
}

/** The text of the amount line of a Discover card (.card-amount): "RM 120 of RM 500" and then "24%" (B-96). */
export function cardAmountText(locale: Locale, raised: number, target: number) {
  const money = { raised: formatMoney(raised, locale), target: formatMoney(target, locale) };
  return fill(messages(locale).Browse.amount.replace(/<\/?b>/g, ""), money) + percentOf(locale, raised, target);
}
