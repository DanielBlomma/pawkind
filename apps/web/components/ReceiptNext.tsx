import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";
import { FollowButton } from "./FollowButton";
import { ShareCampaign } from "./ShareCampaign";

/** The optional next steps after a donation: Follow, Sponsor and Share. */
export function ReceiptNext({ view: { campaign, animal } }: { view: CampaignView }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  return (
    <div className="pk-card">
      <h2>{t("nextTitle")}</h2>
      <ul className="donate-next">
        <li>
          <FollowButton animalId={animal.id} animal={animal.name} />
        </li>
        <li>
          <Link href={`/campaigns/${campaign.id}/sponsor`} className="pk-link campaign-text-link">
            {t("sponsor")}
          </Link>
          <p>{t("sponsorHint", { animal: animal.name })}</p>
        </li>
        <li>
          <ShareCampaign campaignId={campaign.id} campaignName={campaign.name[locale]} />
        </li>
      </ul>
    </div>
  );
}
