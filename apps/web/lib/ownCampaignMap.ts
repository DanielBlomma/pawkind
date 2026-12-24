import type { Locale } from "../i18n/routing";
import type { NewCampaign } from "./newCampaignStore";
import type { OwnCampaign, OwnFacts } from "./ownCampaign";

/** The message key of each status (Shelter.status and Shelter.statusHint). */
export const ownStatusKey = { draft: "draft", in_review: "inReview", published: "published", rejected: "rejected" } as const;

/**
 * A campaign for the editor parts. The API keeps no photo before B-23 (#2715), so it has none.
 * locale: the language of the saved facts of an API campaign. A tab draft has none.
 */
export type EditorCampaign = Omit<NewCampaign, "photo"> & { photo?: string; locale?: Locale };

export function editorCampaign({ id, locale, facts }: OwnCampaign): EditorCampaign {
  const { animal_name, species, age, care_need, target, evidence } = facts;
  return { id, locale, animalName: animal_name, species, age, careNeed: care_need, target, evidenceName: evidence.name };
}

/** The facts of step 3 for the API. Without the evidence type, the API refuses them. */
export function ownFacts(draft: Omit<NewCampaign, "id">): OwnFacts {
  const { animalName, species, age, careNeed, target, evidenceName } = draft;
  const evidence = { name: evidenceName, type: draft.evidenceType ?? "" };
  return { animal_name: animalName, species, age, care_need: careNeed, target, evidence };
}
