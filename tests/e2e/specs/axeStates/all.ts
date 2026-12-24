import { accountStates } from "./accounts";
import { campaignStates } from "./campaign";
import { confirmStates } from "./confirm";
import { discoverStates } from "./discover";
import { donateStates } from "./donate";
import { donorStates } from "./donor";
import { draftStates } from "./draft";
import { loadingStates } from "./loading";
import { moderationStates } from "./moderation";
import { newCampaignStates } from "./newCampaign";
import { receiptStates } from "./receipt";
import { shelterPageStates } from "./shelterPage";
import { sponsorStates } from "./sponsor";
import { updateStates } from "./update";

/** Each state after a visitor action that the full-site check scans (B-138). The first states are in prototypePages. */
export const states = [
  ...discoverStates,
  ...campaignStates,
  ...donateStates,
  ...confirmStates,
  ...receiptStates,
  ...accountStates,
  ...donorStates,
  ...sponsorStates,
  ...newCampaignStates,
  ...draftStates,
  ...updateStates,
  ...shelterPageStates,
  ...moderationStates,
  ...loadingStates,
];
