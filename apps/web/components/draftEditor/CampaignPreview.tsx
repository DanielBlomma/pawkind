import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import type { Locale } from "../../i18n/routing";
import type { DraftParts } from "../../lib/draftParts";
import { otherLang } from "../../lib/otherLang";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { previewContent } from "../../lib/previewContent";
import { CampaignCard } from "../CampaignCard";
import { CampaignText } from "../CampaignText";
import { useDashboard } from "../DashboardContext";

/** place: the place that the shelter selected in the editor, before the API keeps it. */
export type PreviewProps = { campaign: EditorCampaign; parts: DraftParts; place?: string };

/**
 * The campaign as donors see it: the same card and text as the campaign page (B-179). Donate is only a text with the
 * look of the button. The text has the language of the campaign; the photo description has the language of the page.
 */
export function CampaignPreview({ campaign, parts, place }: PreviewProps) {
  const t = useTranslations();
  const page = useLocale() as Locale;
  const { shelter } = useDashboard();
  const animal = campaign.animalName;
  const content = previewContent(campaign, parts, { ...shelter, location: shelter.location ?? (place || null) });
  // A campaign of the API without a photo (B-23) shows none; the send asks for it (B-66).
  const photo = campaign.photo && (
    <Image className="campaign-image" src={campaign.photo} alt={t("NewCampaign.photoAlt", { animal })} width={640} height={360} unoptimized />
  );
  return (
    <article className="draft-preview">
      {parts.title && <h2 lang={otherLang(campaign.locale, page)}>{parts.title}</h2>}
      <CampaignCard content={content} photo={photo}>
        <span className="pk-button pk-button--primary campaign-donate">{t("Campaign.donate", { animal })}</span>
      </CampaignCard>
      <CampaignText content={content} heading="h3" />
    </article>
  );
}
