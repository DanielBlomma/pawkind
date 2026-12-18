import { useFormatter, useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { Campaign } from "../lib/campaigns";
import { formatMoney } from "../lib/money";

/** The progress of a campaign as text, and a bar that repeats the text. The browse card and the campaign page use it. */
export function CampaignProgress({ campaign }: { campaign: Pick<Campaign, "raised" | "target"> }) {
  const t = useTranslations("Campaign");
  const format = useFormatter();
  const locale = useLocale() as Locale;
  const ratio = campaign.target > 0 ? campaign.raised / campaign.target : 0;
  return (
    <>
      <p className="campaign-progress-text">
        {t("progress", {
          raised: formatMoney(campaign.raised, locale),
          target: formatMoney(campaign.target, locale),
          percent: format.number(ratio, { style: "percent", maximumFractionDigits: 0 }),
        })}
      </p>
      {/* The bar shows the same value as the text above, so it is hidden from screen readers. */}
      <div className="campaign-bar" aria-hidden="true">
        <div className="campaign-bar-fill" style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
      </div>
    </>
  );
}
