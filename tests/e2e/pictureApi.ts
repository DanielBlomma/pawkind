import { createServer, request as send } from "node:http";

/**
 * The API of the picture web app (B-96, B-75): node pictureApi.ts PORT UPSTREAM. Other tests add shelters and
 * campaigns, so the picture tests get the artifact data: the 4 seed shelters and at most 2 campaigns of Paws Haven
 * KL. Each other request goes to the real API as it is.
 */
const [port, upstream] = [Number(process.argv[2]), new URL(process.argv[3])];
const seed = ["island-animal-rescue", "selangor-stray-care", "paws-haven-kl", "johor-furry-friends"];
type Item = { id?: string; shelter?: { id?: string } };

function fixed(path: string, list: Item[]) {
  if (path === "/shelter-pages") return list.filter(({ id }) => seed.includes(id ?? ""));
  let kl = 0;
  return list.filter(({ shelter }) => shelter?.id !== "paws-haven-kl" || ++kl <= 2);
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? "/", upstream);
  const filtered = request.method === "GET" && ["/shelter-pages", "/campaigns"].includes(url.pathname);
  // No compression, so the filter can read the JSON.
  const headers = { ...request.headers, host: upstream.host, "accept-encoding": "identity" };
  const options = { method: request.method, headers };
  const forward = send(url, options, (answer) => {
    if (!filtered || answer.statusCode !== 200) {
      response.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(response);
      return;
    }
    const chunks: Buffer[] = [];
    answer.on("data", (chunk: Buffer) => chunks.push(chunk));
    answer.on("end", () => {
      const list = fixed(url.pathname, JSON.parse(Buffer.concat(chunks).toString()) as Item[]);
      response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(list));
    });
  });
  forward.on("error", () => response.writeHead(502).end());
  request.pipe(forward);
});
server.listen(port, "127.0.0.1", () => process.stdout.write("The picture API runs\n"));
