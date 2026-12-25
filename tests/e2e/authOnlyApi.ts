import { createServer, request as send } from "node:http";

/**
 * An API that answers only the session check (B-138 T3): node authOnlyApi.ts PORT UPSTREAM. GET /auth/me goes to
 * the real API, so a logged-in user stays logged in. Each other request gets 503, as when the data of the API does not
 * answer. Thus the API error states of the logged-in pages show.
 */
const [port, upstream] = [Number(process.argv[2]), new URL(process.argv[3])];

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", upstream);
  if (url.pathname === "/health") return void response.writeHead(200).end("ok");
  if (request.method !== "GET" || url.pathname !== "/auth/me") return void response.writeHead(503).end();
  const forward = send(url, { method: "GET", headers: { ...request.headers, host: upstream.host } }, (answer) => {
    response.writeHead(answer.statusCode ?? 502, answer.headers);
    answer.pipe(response);
  });
  forward.on("error", (error) => response.writeHead(502).end(error.message));
  forward.end();
});
server.listen(port, "127.0.0.1");
