import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { Campaign } from "./campaignTypes";
import { formatMoney } from "./money";

type Amounts = Pick<Campaign, "raised" | "target">;

/** The progress as text, and the part of the bar that is full: 0 to 1, also when raised is more than the target. */
export interface Progress {
  text: string;
  full: number;
}

/** Gives the progress of a campaign in the language of the page. The pages and the share image use it. */
export function useProgress(): (amounts: Amounts) => Progress {
  const t = useTranslations("Campaign");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  return ({ raised, target }) => {
    const ratio = target > 0 ? raised / target : 0;
    const percent = format.number(ratio, { style: "percent", maximumFractionDigits: 0 });
    const text = t("progress", { raised: formatMoney(raised, locale), target: formatMoney(target, locale), percent });
    return { text, full: Math.min(ratio, 1) };
  };
}
