import type { Locale } from "../i18n/routing";
import { formatMoney } from "./money";
import type { EditorCampaign } from "./ownCampaignMap";
import { storyOf, type DraftTranslate } from "./storyTexts";

/** A fact that the shelter entered in step 2 of a new campaign. */
export type DraftFact = "animalName" | "species" | "age" | "careNeed" | "target";

/** One part of the draft, with the facts that its text comes from. */
export interface DraftPart {
  part: "title" | "story" | "need";
  text: string;
  sources: DraftFact[];
}

/**
 * The draft of a new campaign from a fixed template (#2132). The text has only the facts of the shelter.
 * The facts are plain values, never template text (#2135).
 */
export function makeDraft(campaign: EditorCampaign, t: DraftTranslate, locale: Locale): DraftPart[] {
  const values = {
    animalName: campaign.animalName,
    careNeed: campaign.careNeed,
    // A normal space after RM, as the template of the API (services/api/app/shelter_campaigns/template.py) has.
    target: formatMoney(campaign.target, locale).replaceAll("\u00a0", " "),
  };
  const sources: DraftFact[] = campaign.age.trim() ? ["animalName", "species", "age"] : ["animalName", "species"];
  return [
    { part: "title", text: t("title", values), sources: ["animalName", "careNeed"] },
    { part: "story", text: storyOf(campaign, t, "story"), sources },
    { part: "need", text: t("need", values), sources: ["target", "careNeed"] },
  ];
}
