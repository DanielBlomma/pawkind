import type { EditorCampaign } from "./ownCampaignMap";

/** A translator for the namespace CampaignDraft, from useTranslations or createTranslator. */
export type DraftTranslate = (
  key: "title" | "story" | "storyAge" | "storyWarm" | "storyWarmAge" | "need",
  values: Record<string, string>,
) => string;

/** A story template with the facts. The age is in it only when the shelter entered it. */
export function storyOf({ animalName, species, age }: EditorCampaign, t: DraftTranslate, name: "story" | "storyWarm") {
  return t(age.trim() ? `${name}Age` : name, { animalName, species, age: age.trim() });
}

/** The fixed story texts for the text suggestions: "warm" and "standard" of the AI draft workflow (services/workflows). */
export const storyTexts = (campaign: EditorCampaign, t: DraftTranslate) => [storyOf(campaign, t, "storyWarm"), storyOf(campaign, t, "story")];
