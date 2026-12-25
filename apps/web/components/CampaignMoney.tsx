import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import type { DetailCampaign } from "../lib/publicCampaign";

/** The target and the raised amount of a campaign, in words and amounts. */
export function CampaignMoney({ campaign }: { campaign: Pick<DetailCampaign, "target" | "raised"> }) {
  const t = useTranslations("Campaign");
  const locale = useLocale() as Locale;
  return (
    <dl className="campaign-money">
      <div>
        <dt>{t("target")}</dt>
        <dd>{formatMoney(campaign.target, locale)}</dd>
      </div>
      <div>
        <dt>{t("raised")}</dt>
        <dd>{formatMoney(campaign.raised, locale)}</dd>
      </div>
    </dl>
  );
}
