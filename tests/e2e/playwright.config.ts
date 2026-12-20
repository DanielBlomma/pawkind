import { defineConfig, devices } from "@playwright/test";

import { modelServers } from "./modelServers";
import { worker } from "./worker";

// The app runs on E2E_PORT_BASE, else on 11000, and the API on the next port. The API needs DATABASE_URL (README).
const port = Number(process.env.E2E_PORT_BASE ?? 11000);
const baseURL = `http://127.0.0.1:${port}`;
const apiURL = `http://127.0.0.1:${port + 1}`;
const use = { ...devices["Desktop Chrome"] };
// The specs that add, delete or change the demo data. One at a time, also with --no-deps (README).
const donations = /specs\/(donate\/.*\.spec\.ts|b9\.spec\.ts|b52t\/k2-seed\.spec\.ts|(b20t|b26|b31t|b32|b32t|b53t|b61t|b83t|b84t)\/db\/.*\.spec\.ts)$/;

export default defineConfig({
  testDir: "./specs",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  // A reset before and after all tests, also with --no-deps. The projects run in sequence (README).
  globalSetup: "./specs/donate/reset.ts",
  globalTeardown: "./specs/donate/reset.ts",
  projects: [
    { name: "chromium", use, testIgnore: donations },
    { name: "donations", use, testMatch: donations, workers: 1, dependencies: ["chromium"] },
  ],
  webServer: [
    {
      // The newest schema and the demo data (a second seed adds no duplicates), then the API.
      command: `uv run alembic upgrade head && uv run python -m app.seed && uv run uvicorn app.main:app --host 127.0.0.1 --port ${port + 1}`,
      cwd: "../../services/api",
      url: `${apiURL}/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    worker,
    {
      // A production build, as a user gets it.
      command: `pnpm --filter @pawkind/web build && pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port}`,
      env: { API_URL: apiURL },
      url: `${baseURL}/en`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
    ...modelServers,
  ],
});
