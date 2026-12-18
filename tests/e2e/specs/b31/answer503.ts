import { once } from "node:events";
import { createServer } from "node:http";

import { downPort } from "../b20t/down";

/** On the port of API_URL in the "API down" run: an API that answers 503 to each request. */
export async function start503() {
  const server = createServer((_, outgoing) => outgoing.writeHead(503).end());
  server.listen(downPort, "127.0.0.1");
  await once(server, "listening");
  return async () => {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
  };
}
