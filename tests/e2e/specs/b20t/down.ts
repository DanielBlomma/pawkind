import { createServer, request, type Server } from "node:http";

import { apiURL } from "./api";

/** The closed port that API_URL of the web app points to in the "API down" run (B20_API_DOWN_PORT). */
export const downPort = Number(process.env.B20_API_DOWN_PORT ?? 0);

/** The API answers again: a forwarder on the closed port sends each request, with its headers, to the API of the e2e run. */
export function startApiAgain(): Promise<Server> {
  const target = new URL(apiURL);
  const server = createServer((incoming, outgoing) => {
    const options = { host: target.hostname, port: target.port, path: incoming.url, method: incoming.method, headers: incoming.headers };
    const forwarded = request(options, (answer) => {
      outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(outgoing);
    });
    incoming.pipe(forwarded);
  });
  return new Promise((resolve) => server.listen(downPort, "127.0.0.1", () => resolve(server)));
}
