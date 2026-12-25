import type { NewCampaignSpecies } from "./campaignSpecies";
import type { FactsInput } from "./newCampaign";
import type { NewDraft } from "./pendingRecord";

/** The facts of the request, as step 2 keeps them. */
export function factsOf({ animalName, species, age, careNeed, target, evidenceName, evidenceType }: NewDraft): FactsInput {
  const evidence = new File([], evidenceName, { type: evidenceType });
  return { animalName, species: species as NewCampaignSpecies, age, careNeed, target: String(target), evidence };
}

/** The photo of the request, as step 1 keeps it. */
export const photoOf = ({ photo, photoSha256 }: NewDraft) => ({ file: new File([], "photo.jpg"), url: photo, sha256: photoSha256 });
