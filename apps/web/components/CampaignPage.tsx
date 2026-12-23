import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import type { DetailView } from "../lib/publicCampaign";
import { formatMoney } from "../lib/money";
import { originalLang } from "../lib/translationState";
import { shownUpdates } from "../lib/updateList";
import { CampaignHero } from "./CampaignHero";
import { CampaignUpdates } from "./CampaignUpdates";
import { ReportCampaign } from "./report/ReportCampaign";
import { TranslationNote } from "./TranslationNote";

/** Screen 2: a campaign with its purpose, money, source, story, shelter, updates and Report. */
export function CampaignPage({ view }: { view: DetailView }) {
  const { campaign, animal, shelter } = view;
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const location = t(`Locations.${shelter.location}`);
  const lang = originalLang(campaign, locale);
  return (
    <>
      <CampaignHero view={view} />
      <TranslationNote campaign={campaign} />

      <div className="pk-card">
        <h2>{t("Campaign.purposeTitle")}</h2>
        <p lang={lang}>{campaign.purpose[locale]}</p>
        <dl className="campaign-money">
          <div>
            <dt>{t("Campaign.target")}</dt>
            <dd>{formatMoney(campaign.target, locale)}</dd>
          </div>
          <div>
            <dt>{t("Campaign.raised")}</dt>
            <dd>{formatMoney(campaign.raised, locale)}</dd>
          </div>
        </dl>

        <h2>{t("Campaign.verificationTitle")}</h2>
        <p>{campaign.verification[locale]}</p>

        <h2>{t("Campaign.storyTitle", { animal: animal.name })}</h2>
        <p lang={lang}>{campaign.story[locale]}</p>

        <h2>{t("Campaign.shelterTitle")}</h2>
        <p>{t("Campaign.shelterText", { shelter: shelter.name, location })}</p>
      </div>

      <CampaignUpdates campaignId={campaign.id} fixture={shownUpdates(campaign.updates, locale)} />

      <ReportCampaign campaignId={campaign.id} />
    </>
  );
}
