import { limits } from "./limits";
import { modelServers } from "./modelServers";
import { worker } from "./worker";

const port = Number(process.env.E2E_PORT_BASE ?? 11000);
export const baseURL = `http://127.0.0.1:${port}`;
const apiURL = `http://127.0.0.1:${port + 1}`;
/** The picture web app (B-96, B-75): the same build on the fixed data of pictureApi.ts. */
export const pictureURL = `http://127.0.0.1:${port + 7}`;

export const webServers = [
  {
    // The newest schema and the demo data (a second seed adds no duplicates), then the API.
    command: `uv run alembic upgrade head && uv run python -m app.seed && uv run uvicorn app.main:app --host 127.0.0.1 --port ${port + 1}`,
    cwd: "../../services/api",
    // The links of the Share kit go to the web app (B-139).
    env: { WEB_URL: baseURL, ...limits },
    url: `${apiURL}/health`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  worker,
  {
    // A production build, as a user gets it.
    command: `pnpm --filter @pawkind/web build && pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port}`,
    env: { API_URL: apiURL, ...limits },
    url: `${baseURL}/en`,
    reuseExistingServer: false,
    timeout: 300_000,
  },
  ...modelServers,
  {
    command: `node pictureApi.ts ${port + 8} ${apiURL}`,
    url: `http://127.0.0.1:${port + 8}/health`,
    reuseExistingServer: false,
  },
  {
    command: `pnpm --filter @pawkind/web start --hostname 127.0.0.1 --port ${port + 7}`,
    env: { API_URL: `http://127.0.0.1:${port + 8}`, ...limits },
    url: `${pictureURL}/en`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
];
