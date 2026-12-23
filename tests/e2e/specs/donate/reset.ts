import { deleteTestDonations } from "./db";
import { hideApprovedCampaigns } from "./hideApproved";

// The globalSetup and the globalTeardown of playwright.config.ts. Playwright runs them before the first test and after
// the last test, also with --no-deps. Then the raised amounts of the API pages are the seed amounts again, and Discover
// shows only the seed campaigns (B-66).
export default function reset() {
  deleteTestDonations();
  hideApprovedCampaigns();
}
