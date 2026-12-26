import { useLocale, useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import type { StepView } from "../lib/campaignStep";
import type { PaymentMethod } from "../lib/paymentMethod";
import { formatMoney } from "../lib/money";
import { originalLang } from "../lib/translationState";
import { ConfirmDonation } from "./ConfirmDonation";
import { SimulationNotice } from "./SimulationNotice";

type Props = { view: StepView; amount: number; method: PaymentMethod; locked: boolean };

/** Screen 3, the review step: the donor checks the amount and the recipient, then pays with the simulated method. */
export function DonateReviewPage({ view: { campaign, shelter }, amount, method, locked }: Props) {
  const t = useTranslations("Donate");
  const locale = useLocale() as Locale;
  const lang = originalLang(campaign, locale);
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
      <dl className="pk-card donate-summary">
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
          <dd lang={lang}>{campaign.name[locale]}</dd>
        </div>
        <div>
          <dt>{t("reviewShelter")}</dt>
          <dd>{shelter.name}</dd>
        </div>
      </dl>
      <div className="pk-card">
        <ConfirmDonation campaignId={campaign.id} campaign={campaign.name[locale]} lang={lang} amount={amount} method={method} locked={locked} />
      </div>
    </>
  );
}
