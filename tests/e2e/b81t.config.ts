import { devices, type PlaywrightTestConfig } from "@playwright/test";

import base from "./playwright.config";

/**
 * B-81 criterion 2: the API image (with its worker, services/api/start.sh) and the web app run before the test, on
 * E2E_PORT_BASE + 1 and E2E_PORT_BASE (specs/b81t/k2.spec.ts). This config starts no server and no worker of its
 * own, so only the worker in the image can make the draft.
 */
const config: PlaywrightTestConfig = {
  testDir: "./specs/b81t",
  reporter: "list",
  use: { ...base.use, ...devices["Desktop Chrome"] },
};

export default config;
