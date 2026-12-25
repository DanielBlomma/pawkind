import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import type { Locale } from "../../i18n/routing";
import type { DraftParts } from "../../lib/draftParts";
import { otherLang } from "../../lib/otherLang";
import type { EditorCampaign } from "../../lib/ownCampaignMap";

/** The campaign as the campaign page shows it: the photo (when the campaign has one), the title, the story and the need. The text is never HTML. */
export function CampaignPreview({ campaign, parts }: { campaign: EditorCampaign; parts: DraftParts }) {
  const t = useTranslations("NewCampaign");
  // The text has the language of the campaign; the photo description has the language of the page.
  const lang = otherLang(campaign.locale, useLocale() as Locale);
  return (
    <article className="pk-card draft-preview">
      {/* A campaign of the API without a photo (B-23) shows none; the send asks for it (B-66). */}
      {campaign.photo && (
        <Image
          className="new-campaign-photo"
          src={campaign.photo}
          alt={t("photoAlt", { animal: campaign.animalName })}
          width={640}
          height={480}
          unoptimized
        />
      )}
      <h2 lang={lang}>{parts.title}</h2>
      <p className="draft-preview-text" lang={lang}>
        {parts.story}
      </p>
      <p className="draft-preview-text" lang={lang}>
        {parts.need}
      </p>
    </article>
  );
}
