import { screen } from "@testing-library/react";

import { DraftEditorPage } from "../../components/draftEditor/DraftEditorPage";
import { addDemoCampaign } from "../../lib/demo/demoCampaigns";
import type { NewCampaign } from "../../lib/newCampaignStore";
import { messages, renderIn } from "../new-campaign/helpers";

export { messages };
export const photoUrl = "data:image/jpeg;base64,AAAA";

/** The facts of step 2 of a demo campaign. */
export const bobby: Omit<NewCampaign, "id"> = {
  animalName: "Bobby",
  species: "dog",
  age: "3 years",
  careNeed: "Surgery on a broken leg",
  target: 1500,
  evidenceName: "estimate.pdf",
  photo: photoUrl,
};

/** Saves a Draft in the demo store and opens its editor. */
export function openEditor(locale: "en" | "ms", facts: Omit<NewCampaign, "id"> = bobby) {
  const saved = addDemoCampaign(facts);
  renderIn(locale, <DraftEditorPage id={saved.id} />);
  return saved;
}

export const area = (label: string) => screen.getByLabelText(label) as HTMLTextAreaElement;
