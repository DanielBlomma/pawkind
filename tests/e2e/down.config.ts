import { defineConfig, devices } from "@playwright/test";

import { limits } from "./limits";
import { apiURL } from "./specs/b20t/api";
import { webServers } from "./webServers";
import { worker } from "./worker";

// The API down run of B-75, B-138, B-194: a web app with API_URL on a closed port. Run it with
// "pnpm exec playwright test -c down.config.ts". Its ports come after those of playwright.config.ts.
// The API of playwright.config.ts also runs, only for the login of the logged-in pages (B-138 T3): the browser gets
// the session cookie from it.
const port = Number(process.env.E2E_PORT_BASE ?? 11000) + 20;
process.env.B20_API_DOWN_PORT = String(port + 1);
// A second web app on the same build, with an API that answers only the session check (authOnlyApi.ts).
process.env.B138_AUTH_ONLY_URL = `http://127.0.0.1:${port + 2}`;

export default defineConfig({
  testDir: "./specs",
  testMatch: /(axeStates|b75map|b194t?(\/retry)?)\/down\.spec\.ts$/,
  // b194 starts the API again.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], baseURL: `http://127.0.0.1:${port}` } }],
  webServer: [
    webServers[0],
    // An approval (B-194) waits for the worker.
    worker,
    {
      command: `pnpm --filter @pawkind/web build && pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port}`,
      env: { API_URL: `http://127.0.0.1:${port + 1}`, ...limits },
      url: `http://127.0.0.1:${port}/en`,
      reuseExistingServer: false,
      timeout: 300_000,
    },
    { command: `node authOnlyApi.ts ${port + 3} ${apiURL}`, url: `http://127.0.0.1:${port + 3}/health` },
    {
      command: `pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port + 2}`,
      env: { API_URL: `http://127.0.0.1:${port + 3}`, ...limits },
      url: `${process.env.B138_AUTH_ONLY_URL}/en`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
