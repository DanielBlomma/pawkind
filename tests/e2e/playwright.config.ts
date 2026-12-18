import { defineConfig, devices } from "@playwright/test";

// The app runs on the first port of the port block of the agent (E2E_PORT_BASE), else on 11000. The API runs on the
// next port. The API needs DATABASE_URL (README "API database").
const port = Number(process.env.E2E_PORT_BASE ?? 11000);
const baseURL = `http://127.0.0.1:${port}`;
const apiURL = `http://127.0.0.1:${port + 1}`;

export default defineConfig({
  testDir: "./specs",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: /b20t\/db\// },
    // The specs that change the database of the API run alone, after the others.
    { name: "db", use: { ...devices["Desktop Chrome"] }, testMatch: /b20t\/db\/.*\.spec\.ts$/, dependencies: ["chromium"] },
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
