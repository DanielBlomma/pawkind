import { createServer, request, type IncomingMessage, type ServerResponse } from "node:http";

import { baseURL } from "../../webServers";
import { locales, type Loc } from "../b12t";
import { read, type Sent } from "./sent";

/** A port of its own for each language, so that the two tests can run at the same time. */
export const portOf = (locale: Loc) => Number(process.env.E2E_PORT_BASE ?? 11000) + 30 + locales.indexOf(locale);

/** Sends the request to the web app, and its answer to the browser. */
function forward(incoming: IncomingMessage, bytes: Buffer, answer: ServerResponse) {
  const { method, headers, url = "" } = incoming;
  const next = request(new URL(url, baseURL), { method, headers }, (result) => {
    answer.writeHead(result.statusCode!, result.headers);
    result.pipe(answer);
  });
  next.on("error", (error) => answer.destroy(error));
  next.end(bytes);
}

/**
 * Records the real bytes of each request from the browser to the web app. Playwright does not show the bytes of a file in a
 * request. The app is at this port for the test.
 */
export async function recordRequests(port: number) {
  const sent: Sent[] = [];
  const server = createServer(async (incoming, answer) => {
    const bytes = Buffer.concat(await incoming.toArray());
    sent.push(read(incoming, bytes));
    forward(incoming, bytes, answer);
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  const close = () => (server.closeAllConnections(), server.close());
  return { sent, close };
}
