import { once } from "node:events";
import { createServer, request, type IncomingMessage, type ServerResponse } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";

import { apiURL } from "../b20t/api";
import { downPort } from "../b20t/down";
import { test as base } from "../consoleErrors";

/** "ok": the answer of the real API. "fail": 503. "silent": the API accepts the connection and never answers. */
type Rule = (path: string) => "ok" | "fail" | "silent";

function forward({ url = "/", headers }: IncomingMessage, outgoing: ServerResponse) {
  const sent = request(new URL(url, apiURL), { headers }, (real) => {
    outgoing.writeHead(real.statusCode ?? 502, real.headers);
    real.pipe(outgoing);
  });
  sent.end();
}

/**
 * startApi opens the port of the API in the API down run. Before it, the port refuses each connection. The first
 * request starts the API, and no request gets an answer before startMs. The test can change the rule, and log has each
 * path with its answer.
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
        api.log.push(`${answer} ${incoming.url}`);
        if (answer === "fail") outgoing.writeHead(503).end();
        if (answer === "ok") forward(incoming, outgoing);
      });
      await once(server.listen(downPort, "127.0.0.1"), "listening");
      return api;
    });
    server.closeAllConnections();
    server.close();
  },
});
