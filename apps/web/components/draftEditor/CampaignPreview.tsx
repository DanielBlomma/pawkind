import { useTranslations } from "next-intl";
import Image from "next/image";

import type { DraftParts } from "../../lib/draftParts";
import type { NewCampaign } from "../../lib/newCampaignStore";

/** The campaign as the campaign page shows it: the photo, the title, the story and the need. The text is never HTML. */
export function CampaignPreview({ campaign, parts }: { campaign: NewCampaign; parts: DraftParts }) {
  const t = useTranslations("NewCampaign");
  return (
    <article className="pk-card draft-preview">
      <Image
        className="new-campaign-photo"
        src={campaign.photo}
        alt={t("photoAlt", { animal: campaign.animalName })}
        width={640}
        height={480}
        unoptimized
      />
      <h2>{parts.title}</h2>
      <p className="draft-preview-text">{parts.story}</p>
      <p className="draft-preview-text">{parts.need}</p>
    </article>
  );
}
