import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type Server } from "node:http";

import { limits } from "../../limits";

const base = Number(process.env.E2E_PORT_BASE ?? 11000);
const apiPort = base + 6;
/** The second web app (the same build). */
export const recordedWeb = `http://127.0.0.1:${base + 5}`;
/** Each request to the API, as "METHOD path". */
export const apiRequests: string[] = [];

let api: Server;
let web: ChildProcess;

/** Waits for "Ready" of the new process. It fails when the process stops first (a used port). */
function ready(child: ChildProcess) {
  return new Promise<void>((done, fail) => {
    child.stdout?.on("data", (chunk) => String(chunk).includes("Ready") && done());
    child.once("exit", (code) => fail(new Error(`The web app stopped (${code})`)));
  });
}

/**
 * B-118 criterion 3: an API that records each request and answers 503, and a second web app on it. A test sees each
 * request of the web app to the API.
 */
export async function startRecorded() {
  api = createServer((request, response) => {
    apiRequests.push(`${request.method} ${request.url}`);
    response.writeHead(503).end();
  });
  await new Promise<void>((done) => api.listen(apiPort, "127.0.0.1", done));
  const args = ["--filter", "@pawkind/web", "start", "--hostname", "127.0.0.1", "--port", `${base + 5}`];
  const env = { ...process.env, ...limits, API_URL: `http://127.0.0.1:${apiPort}` };
  web = spawn("pnpm", args, { cwd: "../..", env, detached: true, stdio: ["ignore", "pipe", "ignore"] });
  await ready(web);
}

/** Stops the web app (with its child processes), then always the API. */
export async function stopRecorded() {
  try {
    if (web?.pid) process.kill(-web.pid, "SIGTERM");
  } catch {
    // ESRCH: it stopped already.
  }
  if (api) await new Promise((done) => api.close(done));
}

/** Each write request (not GET). */
export const writeRequests = () => apiRequests.filter((line) => !line.startsWith("GET "));
