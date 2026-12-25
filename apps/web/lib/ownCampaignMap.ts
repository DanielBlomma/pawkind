import type { DemoCampaign } from "./demo/demoTypes";
import type { NewCampaign } from "./newCampaignStore";
import type { OwnCampaign, OwnFacts } from "./ownCampaign";

/** The message key of each status (Shelter.status and Shelter.statusHint). */
export const ownStatusKey = { draft: "draft", in_review: "inReview", published: "published", rejected: "rejected" } as const;

/**
 * A campaign for the editor parts. photo: the address of its first photo in the API (B-23), when it has one. locale: the
 * language of the saved text (B-124). DemoParts: why the demo moderator rejected a campaign, and the language of its facts.
 * No id: a new campaign that is not saved yet.
 */
type DemoParts = Pick<DemoCampaign, "reason" | "reasonLocale" | "factsLocale">;
export type EditorCampaign = Omit<NewCampaign, "id" | "photo"> & { id?: string; photo?: string } & DemoParts;

export function editorCampaign({ id, facts, locale, revision }: OwnCampaign) {
  const { animal_name, species, age, care_need, target, evidence } = facts;
  return { id, animalName: animal_name, species, age, careNeed: care_need, target, evidenceName: evidence.name, locale, parts: revision.parts };
}

/** The facts of step 3 for the API. Without the evidence type, the API refuses them. */
export function ownFacts(draft: Omit<NewCampaign, "id">): OwnFacts {
  const { animalName, species, age, careNeed, target, evidenceName } = draft;
  const evidence = { name: evidenceName, type: draft.evidenceType ?? "" };
  return { animal_name: animalName, species, age, care_need: careNeed, target, evidence };
}
