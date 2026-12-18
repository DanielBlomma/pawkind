import { createServer, request, type Server } from "node:http";

import { apiURL } from "../../b20t/api";
import { downPort } from "../../b20t/down";

/**
 * The API answers again: a forwarder on the closed port sends each request, with its headers, to the API of the e2e
 * run. POST /donations needs the Idempotency-Key header. (b20t/down.ts sends no headers; B-20 does not change here.)
 */
export function startApiAgain(): Promise<Server> {
  const target = new URL(apiURL);
  const server = createServer((incoming, outgoing) => {
    const { url: path, method, headers } = incoming;
    const forwarded = request({ host: target.hostname, port: target.port, path, method, headers }, (answer) => {
      outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(outgoing);
    });
    incoming.pipe(forwarded);
  });
  return new Promise((resolve) => server.listen(downPort, "127.0.0.1", () => resolve(server)));
}
