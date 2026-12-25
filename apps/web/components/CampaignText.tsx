import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../i18n/routing";
import { formatMoney } from "../lib/money";
import type { CampaignContent } from "../lib/previewContent";
import { originalLang } from "../lib/translationState";

/** verification: who verified the need. The live preview has none. */
type Props = { content: CampaignContent; heading: "h2" | "h3"; verification?: string };

/**
 * The text of the campaign page and of the live preview: the purpose, the money, the story and the shelter. The text of
 * the shelter keeps its line breaks and is never HTML. An empty text of the editor shows nothing.
 */
export function CampaignText({ content: { campaign, animal, shelter }, heading: Heading, verification }: Props) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const own = { className: "campaign-text", lang: originalLang(campaign, locale) };
  const [purpose, story] = [campaign.purpose[locale], campaign.story[locale]];
  const location = shelter.location && t(`Locations.${shelter.location}`);
  return (
    <div className="pk-card">
      <Heading>{t("Campaign.purposeTitle")}</Heading>
      {purpose && <p {...own}>{purpose}</p>}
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
      {verification !== undefined && (
        <>
          <Heading>{t("Campaign.verificationTitle")}</Heading>
          <p>{verification}</p>
        </>
      )}
      <Heading>{t("Campaign.storyTitle", { animal: animal.name })}</Heading>
      {story && <p {...own}>{story}</p>}
      <Heading>{t("Campaign.shelterTitle")}</Heading>
      <p>{location ? t("Campaign.shelterText", { shelter: shelter.name, location }) : shelter.name}</p>
    </div>
  );
}
