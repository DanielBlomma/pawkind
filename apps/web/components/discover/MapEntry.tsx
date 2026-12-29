import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { formatMoney } from "../../lib/money";
import type { PublicView } from "../../lib/publicCampaign";
import { originalLang } from "../../lib/translationState";

/** One published campaign of the selected shelter: the title, the percent, a bar and the amounts. */
export function MapEntry({ view: { campaign } }: { view: PublicView }) {
  const t = useTranslations("DiscoverMap");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const ratio = campaign.target > 0 ? campaign.raised / campaign.target : 0;
  const money = { raised: formatMoney(campaign.raised, locale), target: formatMoney(campaign.target, locale) };
  return (
    <li className="map-entry">
      <p className="map-entry-head">
        <span className="map-entry-title" lang={originalLang(campaign, locale)} data-pk-mask="map-title">
          {campaign.name[locale]}
        </span>
        <span className="map-entry-percent" data-pk-mask="map-percent">
          {format.number(ratio, { style: "percent", maximumFractionDigits: 0 })}
        </span>
      </p>
      {/* The bar shows the percent of the text, so it is hidden from screen readers. */}
      <div className="map-entry-bar" aria-hidden="true" data-pk-mask="map-bar">
        <div style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
      </div>
      <p className="map-entry-amount" data-pk-mask="map-amount">
        {t("amount", money)}
      </p>
    </li>
  );
}
