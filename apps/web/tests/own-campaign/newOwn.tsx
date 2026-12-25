import { NewCampaignForm } from "../../components/newCampaign/NewCampaignForm";
import { fillToReview } from "../new-campaign/flow";
import { messages, renderOwn } from "./helpers";

/** An approved shelter fills steps 1 and 2 of a new campaign and pushes Continue, which makes the draft in the API. */
export async function continueStep2(locale: "en" | "ms") {
  renderOwn(<NewCampaignForm />, locale);
  await fillToReview(messages[locale].NewCampaign);
}
