import { rmSync } from "node:fs";

import { mediaDir } from "../../limits";
import { deleteTestDonations } from "./db";
import { hideApprovedCampaigns } from "./hideApproved";
import { deleteUploadedPhotos } from "./photos";

// The globalSetup and the globalTeardown of playwright.config.ts. Playwright runs them before the first test and after
// the last test, also with --no-deps. Then the raised amounts of the API pages are the seed amounts again, and Discover
// shows only the seed campaigns, and the photo files of the run are gone (B-66) with their rows (B-174).
export default function reset() {
  deleteTestDonations();
  hideApprovedCampaigns();
  deleteUploadedPhotos();
  rmSync(mediaDir, { recursive: true, force: true });
}
