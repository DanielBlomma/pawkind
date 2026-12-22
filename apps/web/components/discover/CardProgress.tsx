import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { Campaign } from "../../lib/campaigns";
import { formatMoney } from "../../lib/money";

/** The progress of a Discover card: the raised amount of the target and the percent, and a bar that repeats it. */
export function CardProgress({ campaign: { raised, target } }: { campaign: Pick<Campaign, "raised" | "target"> }) {
  const t = useTranslations("Browse");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const ratio = target > 0 ? raised / target : 0;
  const money = { raised: formatMoney(raised, locale), target: formatMoney(target, locale) };
  return (
    <div className="card-progress">
      <p className="card-amount" data-pk-mask="card-amount">
        <span>{t.rich("amount", { ...money, b: (chunks) => <b>{chunks}</b> })}</span>
        <span className="card-percent">{format.number(ratio, { style: "percent", maximumFractionDigits: 0 })}</span>
      </p>
      {/* The bar shows the same value as the text above, so it is hidden from screen readers. */}
      <div className="card-bar" aria-hidden="true" data-pk-mask="card-bar">
        <div style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
      </div>
    </div>
  );
}
