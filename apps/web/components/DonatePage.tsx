import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { StepView } from "../lib/campaignStep";
import { originalLang } from "../lib/translationState";
import { DonationAmountForm } from "./DonationAmountForm";
import { nameLang } from "./nameLang";
import { SimulationNotice } from "./SimulationNotice";

/** Screen 3, the amount step of the simulated donation for one campaign. */
export function DonatePage({ view: { campaign, animal, shelter } }: { view: StepView }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  return (
    <>
      <h1>{t("title", { animal: animal.name })}</h1>
      <p>{t.rich("recipient", { campaign: campaign.name[locale], shelter: shelter.name, ...nameLang(originalLang(campaign, locale)) })}</p>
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
