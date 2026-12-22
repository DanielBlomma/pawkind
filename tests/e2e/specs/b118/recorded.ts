import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";

import { limits } from "../../limits";

const base = Number(process.env.E2E_PORT_BASE ?? 11000);
const apiPort = base + 6;
/** The second web app (the same build) on the recording API. */
export const recordedWeb = `http://127.0.0.1:${base + 5}`;
/** Each request of the second web app to the API, as "METHOD path". */
export const apiRequests: string[] = [];

let api: Server;
let web: ChildProcess;

async function waitFor(url: string) {
  for (let i = 0; i < 120; i++) {
    const ok = await fetch(url)
      .then((response) => response.ok)
      .catch(() => false);
    if (ok) return;
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`No answer from ${url}`);
}

/**
 * B-118 criterion 3: an API that records each request and answers 503, and a second web app with API_URL on it. A test
 * sees each request of the web server to the API, also one that the browser never sees.
 */
export async function startRecorded() {
  api = createServer((request, response) => {
    apiRequests.push(`${request.method} ${request.url}`);
    response.writeHead(503).end();
  });
  await new Promise<void>((done) => api.listen(apiPort, "127.0.0.1", done));
  const args = ["--filter", "@pawkind/web", "start", "--hostname", "127.0.0.1", "--port", String(base + 5)];
  const env = { ...process.env, ...limits, API_URL: `http://127.0.0.1:${apiPort}` };
  web = spawn("pnpm", args, { cwd: "../..", env, detached: true, stdio: "ignore" });
  await waitFor(`${recordedWeb}/en/moderation/demo`);
}

/** Stops the second web app (with its child processes) and the API. */
export async function stopRecorded() {
  if (web?.pid) process.kill(-web.pid, "SIGTERM");
  await new Promise((done) => api?.close(done));
}

/** Each request to the API that is not GET. */
export const writeRequests = () => apiRequests.filter((line) => !line.startsWith("GET "));
