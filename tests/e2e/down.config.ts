import { defineConfig, devices } from "@playwright/test";

import { limits } from "./limits";

// The API down run of B-138: a web app with API_URL on a closed port, and no API. Run it with
// "pnpm exec playwright test -c down.config.ts". The ports come after the ports of playwright.config.ts.
const port = Number(process.env.E2E_PORT_BASE ?? 11000) + 20;
process.env.B20_API_DOWN_PORT = String(port + 1);

export default defineConfig({
  testDir: "./specs",
  testMatch: /axeStates\/down\.spec\.ts$/,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${port}` } }],
  webServer: {
    command: `pnpm --filter @pawkind/web build && pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port}`,
    env: { API_URL: `http://127.0.0.1:${port + 1}`, ...limits },
    url: `http://127.0.0.1:${port}/en`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
});
