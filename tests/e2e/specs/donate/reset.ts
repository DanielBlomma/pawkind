import { deleteTestDonations } from "./db";

// The globalSetup and the globalTeardown of playwright.config.ts. Playwright runs them before the first test and after
// the last test, also with --no-deps. Then the raised amounts of the API pages are the seed amounts again.
export default function reset() {
  deleteTestDonations();
}
