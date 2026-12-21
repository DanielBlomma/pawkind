import type { PlaywrightTestConfig } from "@playwright/test";

import { limits } from "./limits";

type WebServer = Extract<PlaywrightTestConfig["webServer"], unknown[]>[number];

/**
 * B-71: a second API with an adoption-wait model and a second web app on it (the same build), so a test can compare
 * the app with and without the model. The model is the test model in specs/b71t/model (each dog is a high wait), or
 * the manifest of ADOPTION_E2E_MANIFEST (an absolute path, for example the real model of notebook 04).
 */
const port = Number(process.env.E2E_PORT_BASE ?? 11000);
const api = `http://127.0.0.1:${port + 4}`;
const manifest = process.env.ADOPTION_E2E_MANIFEST ?? "../../tests/e2e/specs/b71t/model/adoption-manifest.json";
const reuseExistingServer = !process.env.CI;

export const modelServers: WebServer[] = [
  {
    command: `uv run uvicorn app.main:app --host 127.0.0.1 --port ${port + 4}`,
    cwd: "../../services/api",
    env: { ADOPTION_MANIFEST_PATH: manifest, ...limits },
    url: `${api}/health`,
    reuseExistingServer,
    timeout: 120_000,
  },
  {
    command: `pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port + 3}`,
    env: { API_URL: api, ...limits },
    url: `http://127.0.0.1:${port + 3}/en`,
    reuseExistingServer,
    timeout: 120_000,
  },
];
