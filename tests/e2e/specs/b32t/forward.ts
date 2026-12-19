import { createServer, request, type Server } from "node:http";

import { downPort } from "../b20t/down";
import { api } from "./api";

/** The API answers again: a forwarder on the closed port sends each request with its headers to the API. A path
 * that matches broken gets 503. */
export function forward(broken?: RegExp): Promise<Server> {
  const target = new URL(api);
  const server = createServer((incoming, outgoing) => {
    if (broken?.test(incoming.url ?? "")) return void outgoing.writeHead(503).end();
    const options = { host: target.hostname, port: target.port, path: incoming.url, method: incoming.method, headers: incoming.headers };
    const forwarded = request(options, (answer) => {
      outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(outgoing);
    });
    incoming.pipe(forwarded);
  });
  return new Promise((resolve) => server.listen(downPort, "127.0.0.1", () => resolve(server)));
}

/** Stops the forwarder and its open connections: the API does not answer again. */
export function stop(server: Server) {
  server.closeAllConnections();
  server.close();
}
