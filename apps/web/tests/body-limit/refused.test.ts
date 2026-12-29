// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

import { forward } from "../../lib/apiForward";
import { stub } from "../shelter-page/forwardStub";
import { countedBody, limit, post } from "./stream";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

test("a Content-Length above 6 MB gives 413, and the code does not read the body", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  const { body, count } = countedBody(limit + 1);
  const result = await forward(post("/api/x", body, { "content-length": String(limit + 1) }), "/x");
  expect([result.status, await result.json()]).toEqual([413, { detail: "Too large" }]);
  expect(count.read).toBe(0);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("another origin gives 403, and the code does not read the body", async () => {
  const { body, count } = countedBody(5 * limit);
  expect((await forward(post("/api/x", body, { origin: "https://attacker.example" }), "/x")).status).toBe(403);
  expect(count.read).toBe(0);
});

test("a body that stops with an error sends nothing to the API", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  const chunks = [() => new Uint8Array(1000)];
  const pull = (controller: ReadableStreamDefaultController) => {
    const next = chunks.pop();
    if (next) controller.enqueue(next());
    else controller.error(new Error("aborted"));
  };
  expect((await forward(post("/api/x", new ReadableStream({ pull })), "/x")).status).toBe(502);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("a change with no body goes to the API with no body", async () => {
  const fetchMock = stub(new Response(null, { status: 204 }));
  const headers = { host: "web.test", origin: "http://web.test" };
  await forward(new Request("http://web.test/api/x", { method: "DELETE", headers }), "/x");
  expect(fetchMock.mock.calls[0][1]?.body).toBeUndefined();
});
