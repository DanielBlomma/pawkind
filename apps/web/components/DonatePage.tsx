import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";
import { DonationAmountForm } from "./DonationAmountForm";
import { SimulationNotice } from "./SimulationNotice";

/** Screen 3, the amount step of the simulated donation for one campaign. */
export function DonatePage({ view: { campaign, animal, shelter } }: { view: CampaignView }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  return (
    <>
      <h1>{t("title", { animal: animal.name })}</h1>
      <p>{t("recipient", { campaign: campaign.name[locale], shelter: shelter.name })}</p>
      <SimulationNotice />
      <div className="pk-card">
        <DonationAmountForm campaignId={campaign.id} />
      </div>
      <p>
        <Link href={`/campaigns/${campaign.id}`} className="pk-link campaign-text-link">
          {t("backToCampaign")}
        </Link>
      </p>
    </>
  );
}
