import { defineConfig, devices } from "@playwright/test";

import { baseURL, webServers } from "./webServers";

const use = { ...devices["Desktop Chrome"] };
// The specs that add, delete or change the demo data. One at a time, also with --no-deps (README).
// Put a new spec of this kind under specs/<folder>/db/. The last rule then selects it: do not edit this list.
const donationSpecs = [
  String.raw`donate/.*\.spec\.ts`,
  String.raw`b9/.*\.spec\.ts`,
  String.raw`b52t/k2-seed\.spec\.ts`,
  String.raw`[^/]+/db/.*\.spec\.ts`,
];
// The donations project runs these specs, and the chromium project ignores them.
const donations = new RegExp(String.raw`specs/(${donationSpecs.join("|")})$`);

export default defineConfig({
  testDir: "./specs",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  expect: { toHaveScreenshot: { pathTemplate: "{testDir}/../../../docs/design/artifact/{arg}{ext}" } },
  // A reset before and after all tests, also with --no-deps. The projects run in sequence (README).
  globalSetup: "./specs/donate/reset.ts",
  globalTeardown: "./specs/donate/reset.ts",
  projects: [
    { name: "chromium", use, testIgnore: donations },
    // B-66: the campaigns that the chromium specs sent or approved leave the queue and Discover before the donations specs.
    { name: "public-reset", use, testMatch: /specs\/donate\/public-reset\.setup\.ts$/, dependencies: ["chromium"] },
    { name: "donations", use, testMatch: donations, workers: 1, dependencies: ["public-reset"] },
  ],
  webServer: webServers,
});
