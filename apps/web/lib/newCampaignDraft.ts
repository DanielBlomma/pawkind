import { parseAmount } from "./donation";
import { targetLimits, type FactsInput } from "./newCampaign";
import type { NewCampaign } from "./newCampaignStore";

/** The Draft that step 3 shows and saves, or null when the facts are not complete. */
export function draftOf(photo: { url: string; sha256?: string }, facts: FactsInput): Omit<NewCampaign, "id"> | null {
  const target = parseAmount(facts.target, targetLimits);
  if (!facts.evidence || facts.species === "" || "error" in target) return null;
  return {
    animalName: facts.animalName.trim(),
    species: facts.species,
    age: facts.age.trim(),
    careNeed: facts.careNeed.trim(),
    target: target.amount,
    evidenceName: facts.evidence.name,
    evidenceType: facts.evidence.type,
    photo: photo.url,
    photoSha256: photo.sha256,
  };
}
