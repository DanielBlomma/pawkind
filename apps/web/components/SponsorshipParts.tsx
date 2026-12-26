import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { campaignViews } from "../lib/campaigns";
import { formatMoney } from "../lib/money";
import type { PublicView } from "../lib/publicCampaign";
import type { SponsorshipPart } from "../lib/sponsorship";
import { originalLang } from "../lib/translationState";

interface Props {
  parts: SponsorshipPart[];
  amount: number;
  /** The campaigns of the API. When the API does not answer, the page knows only the demo campaigns. */
  views?: PublicView[];
}

/** The part of the amount for each campaign, and the total. The review page and the confirmation use it. */
export function SponsorshipParts({ parts, amount, views = campaignViews }: Props) {
  const t = useTranslations("Sponsors");
  const locale = useLocale() as Locale;

  /** The names of the campaign and its shelter. An id is never a name. */
  function name(id: string) {
    const view = views.find(({ campaign }) => campaign.id === id);
    if (!view) return t("nameMissing");
    return (
      <>
        <span lang={originalLang(view.campaign, locale)}>{view.campaign.name[locale]}</span> – {view.shelter.name}
      </>
    );
  }

  return (
    <div className="pk-card">
      <h2>{t("partsTitle")}</h2>
      <dl className="donate-summary">
        {parts.map((part) => (
          <div key={part.campaignId}>
            <dt>{name(part.campaignId)}</dt>
            <dd>{formatMoney(part.amount, locale)}</dd>
          </div>
        ))}
        <div>
          <dt>{t("total")}</dt>
          <dd>{formatMoney(amount, locale)}</dd>
        </div>
      </dl>
    </div>
  );
}
