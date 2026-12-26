import { accountStates } from "./accounts";
import { campaignStates } from "./campaign";
import { confirmStates } from "./confirm";
import { discoverStates } from "./discover";
import { donateStates } from "./donate";
import { donorStates } from "./donor";
import { draftStates } from "./draft";
import { loadingStates } from "./loading";
import { memberStates } from "./member";
import { memberPageStates } from "./memberPages";
import { moderationStates } from "./moderation";
import { moderatorStates } from "./moderator";
import { newCampaignStates } from "./newCampaign";
import { newCampaignPhotoStates } from "./newCampaignPhoto";
import { receiptStates } from "./receipt";
import { shelterPageStates } from "./shelterPage";
import { sponsorStates } from "./sponsor";
import { updateStates } from "./update";

/**
 * Each state after a visitor action, and each page of a logged-in user, that the full-site check scans (B-138). The
 * first states are in prototypePages. The states that change shared data are in donate/b138.
 */
export const states = [
  ...discoverStates,
  ...campaignStates,
  ...donateStates,
  ...confirmStates,
  ...receiptStates,
  ...accountStates,
  ...donorStates,
  ...sponsorStates,
  ...newCampaignPhotoStates,
  ...newCampaignStates,
  ...draftStates,
  ...updateStates,
  ...shelterPageStates,
  ...moderationStates,
  ...loadingStates,
  ...memberStates,
  ...memberPageStates,
  ...moderatorStates,
];
