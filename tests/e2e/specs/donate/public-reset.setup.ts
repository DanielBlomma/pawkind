import { test } from "@playwright/test";

import { hideApprovedCampaigns } from "./hideApproved";

/** The project public-reset: between the chromium project and the donations project of a full run (B-66). */
test("the campaigns that the chromium specs sent or approved leave the queue and Discover", () => {
  hideApprovedCampaigns();
});
