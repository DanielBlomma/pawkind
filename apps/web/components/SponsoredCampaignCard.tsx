import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import type { SponsoredCampaign } from "../lib/sponsorDashboard";
import { CampaignProgress } from "./CampaignProgress";

/** One campaign on the sponsor dashboard: only the simulated amount and the public progress (memory #2329). */
export function SponsoredCampaignCard({ sponsored }: { sponsored: SponsoredCampaign }) {
  const t = useTranslations("Sponsors");
  const browse = useTranslations("Browse");
  const locale = useLocale() as Locale;
  const { campaign, animal, shelter } = sponsored.view;
  return (
    <li className="pk-card browse-card">
      {/* The demo drawing of the species in the photo area of a Discover card: decorative, because the text gives the animal (#2192). */}
      <div className="card-photo">
        <Image className="browse-image" src={animal.image} alt="" width={160} height={90} unoptimized />
      </div>
      <h2>{campaign.name[locale]}</h2>
      <p className="demo-label">{browse("demoLabel")}</p>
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
