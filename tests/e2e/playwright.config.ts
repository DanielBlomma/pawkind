import { defineConfig, devices } from "@playwright/test";

import { baseURL, webServers } from "./webServers";

const use = { ...devices["Desktop Chrome"] };
// The specs that add, delete or change the demo data. One at a time, also with --no-deps (README).
const donations = /specs\/(donate\/.*\.spec\.ts|b9\/.*\.spec\.ts|b52t\/k2-seed\.spec\.ts|(b20t|b26|b31t|b32|b32t|b53t|b61t|b78|b83t|b84t|b72|b33|b118t|b124t|b75|b75t|b115t|b116t|b139t|b66|b66t|b64t|b159|b94t|b174|b174t)\/db\/.*\.spec\.ts)$/;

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
