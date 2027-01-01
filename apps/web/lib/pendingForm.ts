import type { NewCampaignSpecies } from "./campaignSpecies";
import type { UnsavedDemo } from "./demo/openUnsaved";
import { emptyFacts, type FactsInput } from "./newCampaign";
import type { NewDraft, PendingDraft } from "./pendingRecord";

/** The facts of the request, as step 2 keeps them. The reload lost the evidence file: the draft page asks for it (B-156). */
function factsOf({ animalName, species, age, careNeed, target, evidenceName, evidenceType }: NewDraft): FactsInput {
  const evidence = { name: evidenceName, type: evidenceType ?? "" };
  return { animalName, species: species as NewCampaignSpecies, age, careNeed, target: String(target), evidence };
}

/** The photo of the request, as step 1 keeps it. */
const photoOf = ({ photo, photoSha256 }: NewDraft) => ({ file: new File([], "photo.jpg"), url: photo, sha256: photoSha256 });

/** The campaign before a reload. found: a create request, for step 2. unsaved: a demo campaign, for step 3. */
export type BeforeReload = { found?: PendingDraft; unsaved?: UnsavedDemo };

/** How the form opens: empty at step 1, or with the campaign before a reload. */
export function formStart({ found, unsaved }: BeforeReload) {
  const draft = (found ?? unsaved)?.draft;
  const step = unsaved ? 3 : found ? 2 : 1;
  return { step, facts: draft ? factsOf(draft) : emptyFacts, photo: draft && photoOf(draft) };
}
