import { once } from "node:events";
import { createServer, request } from "node:http";

import { apiURL } from "../../b20t/api";
import { downPort } from "../../b20t/down";

/**
 * The API of the web app, on the port of API_URL in the "API down" run (B20_API_DOWN_PORT). It sends each request
 * with its headers to the API. With drop, the API gets a POST and records it, but its answer never comes back.
 * stop() closes the port, as when the API stops.
 */
export async function startGate() {
  const state = { drop: false };
  const target = new URL(apiURL);
  const server = createServer((incoming, outgoing) => {
    const { url: path, method, headers } = incoming;
    const forwarded = request({ host: target.hostname, port: target.port, path, method, headers }, (answer) => {
      if (state.drop && method === "POST") return void outgoing.socket?.destroy();
      outgoing.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(outgoing);
    });
    incoming.pipe(forwarded);
  });
  server.listen(downPort, "127.0.0.1");
  await once(server, "listening");
  const stop = async () => {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
  };
  return { state, stop };
}

export type Gate = Awaited<ReturnType<typeof startGate>>;
