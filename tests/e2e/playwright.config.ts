import { defineConfig, devices } from "@playwright/test";

// The app runs on E2E_PORT_BASE, else on 11000, and the API on the next port. The API needs DATABASE_URL (README).
const port = Number(process.env.E2E_PORT_BASE ?? 11000);
const baseURL = `http://127.0.0.1:${port}`;
const apiURL = `http://127.0.0.1:${port + 1}`;
const use = { ...devices["Desktop Chrome"] };
const donations = /specs\/(donate\/.*\.spec\.ts|b9\.spec\.ts)$/;
const db = /(b20t|b26t?|b31t|b61t)\/db\/.*\.spec\.ts$/;

export default defineConfig({
  testDir: "./specs",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  // In sequence, because a donation changes the raised amounts (README). To run one file, add --no-deps.
  projects: [
    { name: "reset-first", testMatch: /donate\/reset\.ts$/ },
    { name: "chromium", use, testIgnore: [db, donations], dependencies: ["reset-first"] },
    { name: "donations", use, testMatch: donations, workers: 1, dependencies: ["chromium"] },
    { name: "reset-last", testMatch: /donate\/reset\.ts$/, dependencies: ["donations"] },
    { name: "db", use, testMatch: db, workers: 1, dependencies: ["reset-last"] },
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
    {
      // A production build, so the result is the same as for a user (no development overlay).
      command: `pnpm --filter @pawkind/web build && pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port}`,
      env: { API_URL: apiURL },
      url: `${baseURL}/en`,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
  ],
});
