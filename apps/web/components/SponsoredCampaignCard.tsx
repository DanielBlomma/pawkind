import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import type { SponsoredCampaign } from "../lib/sponsorDashboard";
import { originalLang } from "../lib/translationState";
import { CampaignProgress } from "./CampaignProgress";
import { CardPhoto } from "./CardPhoto";

/** One campaign on the sponsor dashboard: only the simulated amount and the public progress (memory #2329). */
export function SponsoredCampaignCard({ sponsored }: { sponsored: SponsoredCampaign }) {
  const t = useTranslations("Sponsors");
  const locale = useLocale() as Locale;
  const { campaign, animal, shelter } = sponsored.view;
  return (
    <li className="pk-card browse-card">
      <CardPhoto image={animal.image} />
      <h2 lang={originalLang(campaign, locale)}>{campaign.name[locale]}</h2>
      <p>{shelter.name}</p>
      <dl className="donate-summary">
        <div>
          <dt>{t("yourPart")}</dt>
          <dd>{formatMoney(sponsored.amount, locale)}</dd>
        </div>
        <div>
          <dt>{t("campaignProgress")}</dt>
          <dd className="sponsor-progress">
            <CampaignProgress campaign={campaign} />
          </dd>
        </div>
      </dl>
    </li>
  );
}
