import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { findCampaignView } from "../lib/campaigns";
import { formatMoney } from "../lib/money";
import type { SponsorshipPart } from "../lib/sponsorship";

/** The part of the amount for each campaign, and the total. The review page and the confirmation use it. */
export function SponsorshipParts({ parts, amount }: { parts: SponsorshipPart[]; amount: number }) {
  const t = useTranslations("Sponsors");
  const locale = useLocale() as Locale;
  return (
    <div className="pk-card">
      <h2>{t("partsTitle")}</h2>
      <dl className="donate-summary">
        {parts.map((part) => {
          const view = findCampaignView(part.campaignId);
          return (
            <div key={part.campaignId}>
              <dt>{view ? `${view.campaign.name[locale]} – ${view.shelter.name}` : part.campaignId}</dt>
              <dd>{formatMoney(part.amount, locale)}</dd>
            </div>
          );
        })}
        <div>
          <dt>{t("total")}</dt>
          <dd>{formatMoney(amount, locale)}</dd>
        </div>
      </dl>
    </div>
  );
}
