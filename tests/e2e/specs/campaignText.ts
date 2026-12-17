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

/** The progress text of a campaign, as the app shows it. */
export function progressText(locale: Locale, raised: number, target: number) {
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(raised / target);
  return fill(messages(locale).Campaign.progress, {
    raised: formatMoney(raised, locale),
    target: formatMoney(target, locale),
    percent,
  });
}
