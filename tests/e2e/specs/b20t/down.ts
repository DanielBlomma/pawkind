import { createServer, request, type Server } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";

import { apiURL } from "./api";

/** The closed port that API_URL of the web app points to in the "API down" run (B20_API_DOWN_PORT). */
export const downPort = Number(process.env.B20_API_DOWN_PORT ?? 0);

/**
 * The API answers again: a forwarder on the closed port sends each request, with its headers, to the API of the e2e run.
 * With startMs, the first request starts the API, and no request gets an answer before the API has started (B-228).
 */
export function startApiAgain(startMs = 0): Promise<Server> {
  const target = new URL(apiURL);
  let started: Promise<void> | undefined;
  const server = createServer(async (incoming, outgoing) => {
    if (startMs) await (started ??= sleep(startMs));
    const options = { host: target.hostname, port: target.port, path: incoming.url, method: incoming.method, headers: incoming.headers };
    const forwarded = request(options, (answer) => {
      outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(outgoing);
    });
    incoming.pipe(forwarded);
  });
  return new Promise((resolve) => server.listen(downPort, "127.0.0.1", () => resolve(server)));
}
