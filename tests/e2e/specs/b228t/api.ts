import { once } from "node:events";
import { createServer, request, type IncomingMessage, type ServerResponse } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";

import { apiURL } from "../b20t/api";
import { downPort } from "../b20t/down";
import { test as base } from "../consoleErrors";

/** "ok": the answer of the real API. "fail": 503. "silent": no answer on an open connection. */
type Rule = (path: string) => "ok" | "fail" | "silent";

/** The answer of the real API. It gives the status. */
async function forward({ url = "/", method, headers }: IncomingMessage, outgoing: ServerResponse) {
  const sent = request(new URL(url, apiURL), { method, headers }).end();
  const [real] = (await once(sent, "response")) as [IncomingMessage];
  outgoing.writeHead(real.statusCode ?? 502, real.headers);
  real.pipe(outgoing);
  return real.statusCode;
}

/**
 * startApi opens the port of the API: before it, the port refuses each connection. No request gets an answer before
 * startMs after the first one. log has "GET /path 200", or "silent".
 */
type Start = (rule: Rule, startMs?: number) => Promise<{ rule: Rule; log: string[] }>;

export const test = base.extend<{ startApi: Start }>({
  startApi: async ({}, use) => {
    const server = createServer();
    await use(async (rule, startMs = 0) => {
      const api = { rule, log: [] as string[] };
      let started: Promise<void> | undefined;
      server.on("request", async (incoming, outgoing) => {
        await (started ??= sleep(startMs));
        const answer = api.rule(incoming.url ?? "/");
        if (answer === "fail") outgoing.writeHead(503).end();
        const status = answer === "ok" ? await forward(incoming, outgoing) : answer === "fail" ? 503 : answer;
        api.log.push(`${incoming.method} ${incoming.url} ${status}`);
      });
      await once(server.listen(downPort, "127.0.0.1"), "listening");
      return api;
    });
    server.closeAllConnections();
    server.close();
  },
});
