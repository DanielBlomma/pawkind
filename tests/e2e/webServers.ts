import { limits } from "./limits";
import { modelServers } from "./modelServers";
import { worker } from "./worker";

const port = Number(process.env.E2E_PORT_BASE ?? 11000);
export const baseURL = `http://127.0.0.1:${port}`;
const apiURL = `http://127.0.0.1:${port + 1}`;

export const webServers = [
  {
    // The newest schema and the demo data (a second seed adds no duplicates), then the API.
    command: `uv run alembic upgrade head && uv run python -m app.seed && uv run uvicorn app.main:app --host 127.0.0.1 --port ${port + 1}`,
    cwd: "../../services/api",
    env: limits,
    url: `${apiURL}/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  worker,
  {
    // A production build, as a user gets it.
    command: `pnpm --filter @pawkind/web build && pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port}`,
    env: { API_URL: apiURL, ...limits },
    url: `${baseURL}/en`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
  ...modelServers,
];
