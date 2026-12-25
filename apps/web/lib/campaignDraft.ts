import type { Locale } from "../i18n/routing";
import { formatMoney } from "./money";
import type { EditorCampaign } from "./ownCampaignMap";

/** A fact that the shelter entered in step 2 of a new campaign. */
export type DraftFact = "animalName" | "species" | "age" | "careNeed" | "target";

/** One part of the draft, with the facts that its text comes from. */
export interface DraftPart {
  part: "title" | "story" | "need";
  text: string;
  sources: DraftFact[];
}

/** A translator for the namespace CampaignDraft, from useTranslations or createTranslator. */
export type DraftTranslate = (key: "title" | "story" | "storyAge" | "need", values: Record<string, string>) => string;

/**
 * The draft of a new campaign from a fixed template (#2132). The text has only the facts of the shelter.
 * The age is in the story only when the shelter entered it. The facts are plain values, never template text (#2135).
 */
export function makeDraft(campaign: EditorCampaign, t: DraftTranslate, locale: Locale): DraftPart[] {
  const age = campaign.age.trim();
  const values = {
    animalName: campaign.animalName,
    species: campaign.species,
    age,
    careNeed: campaign.careNeed,
    // A normal space after RM, as the template of the API (services/api/app/shelter_campaigns/template.py) has.
    target: formatMoney(campaign.target, locale).replaceAll("\u00a0", " "),
  };
  const story: DraftPart = age
    ? { part: "story", text: t("storyAge", values), sources: ["animalName", "species", "age"] }
    : { part: "story", text: t("story", values), sources: ["animalName", "species"] };
  return [
    { part: "title", text: t("title", values), sources: ["animalName", "careNeed"] },
    story,
    { part: "need", text: t("need", values), sources: ["target", "careNeed"] },
  ];
}
