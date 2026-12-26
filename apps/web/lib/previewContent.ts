import type { DraftParts } from "./draftParts";
import type { EditorCampaign } from "./ownCampaignMap";
import type { DetailCampaign, PublicAnimal } from "./publicCampaign";

/**
 * The parts of a campaign that the campaign page and the live preview of the editor show in the same way (B-179).
 * location is null when the shelter has no place yet.
 */
export interface CampaignContent {
  campaign: Pick<DetailCampaign, "name" | "purpose" | "story" | "target" | "raised" | "original_locale" | "translated">;
  animal: Pick<PublicAnimal, "name">;
  shelter: { name: string; location: string | null };
}

/** The text of the shelter shows on each page language, because a draft has no translation. */
const local = (text: string) => ({ en: text, ms: text });

/** A campaign of the editor with this text, as the campaign page shows it: the need is the purpose, and no money yet. */
export function previewContent(campaign: EditorCampaign, parts: DraftParts, shelter: CampaignContent["shelter"]): CampaignContent {
  return {
    campaign: {
      name: local(parts.title),
      purpose: local(parts.need),
      story: local(parts.story),
      target: campaign.target,
      raised: 0,
      original_locale: campaign.locale,
      translated: false,
    },
    animal: { name: campaign.animalName },
    shelter,
  };
}
