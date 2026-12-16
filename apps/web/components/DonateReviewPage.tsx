import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { CampaignView } from "../lib/campaigns";
import { formatMoney } from "../lib/money";
import { ConfirmDonation } from "./ConfirmDonation";
import { SimulationNotice } from "./SimulationNotice";

/** Screen 3, the review step: the donor checks the amount and the recipient before the simulated payment, and confirms it. */
export function DonateReviewPage({ view: { campaign, shelter }, amount }: { view: CampaignView; amount: number }) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const amountStep = `/campaigns/${campaign.id}/donate?amount=${amount}`;
  return (
    <>
      <p>
        <Link href={amountStep} className="pk-link campaign-text-link">
          {t("backToAmount")}
        </Link>
      </p>
      <h1>{t("reviewTitle")}</h1>
      <SimulationNotice />
      <p>{t("reviewIntro")}</p>
      <dl className="donate-summary">
        <div>
          <dt>{t("reviewAmount")}</dt>
          <dd>{formatMoney(amount, locale)}</dd>
          <dd>
            <Link href={amountStep} className="pk-link campaign-text-link">
              {t("changeAmount")}
            </Link>
          </dd>
        </div>
        <div>
          <dt>{t("reviewCampaign")}</dt>
          <dd>{campaign.name[locale]}</dd>
        </div>
        <div>
          <dt>{t("reviewShelter")}</dt>
          <dd>{shelter.name}</dd>
        </div>
      </dl>
      <ConfirmDonation campaignId={campaign.id} amount={amount} />
    </>
  );
}
