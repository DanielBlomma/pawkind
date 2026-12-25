import type { Mock } from "vitest";

import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { draftPartNames } from "../../lib/draftParts";
import { fillToReview } from "../new-campaign/flow";
import { type } from "../new-campaign/helpers";
import { messages, renderOwn, revised } from "./helpers";

/** The campaign that the API makes from the text of step 3. */
export const made = revised(2, "Edited");

/** An approved shelter types the text of made in step 3 of a new campaign. The API makes the campaign at the first save. */
export async function typeInStep3(create: Mock) {
  create.mockReset().mockResolvedValue({ campaign: made });
  history.replaceState(null, "", "/en/shelters/new?dashboard=own");
  renderOwn(<NewCampaignForm />);
  await fillToReview(messages.en.NewCampaign);
  for (const part of draftPartNames) type(messages.en.DraftEditor.parts[part], made.revision.parts[part]);
}
