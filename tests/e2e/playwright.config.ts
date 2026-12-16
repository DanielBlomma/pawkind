import { defineConfig, devices } from "@playwright/test";

// The app runs on the first port of the port block of the agent (E2E_PORT_BASE), else on 11000.
const port = Number(process.env.E2E_PORT_BASE ?? 11000);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./specs",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // A production build, so the result is the same as for a user (no development overlay).
    command: `pnpm --filter @pawkind/web build && pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port}`,
    url: `${baseURL}/en`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
