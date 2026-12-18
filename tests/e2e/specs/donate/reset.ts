import { test } from "@playwright/test";

import { deleteTestDonations } from "./db";

// The projects "reset-first" and "reset-last" run this file (playwright.config.ts). Then the raised amounts of the
// API pages are the seed amounts again.
test("delete the donations of the e2e tests", () => {
  deleteTestDonations();
});
