import { beforeEach, expect, test, vi } from "vitest";

import { POST } from "../../app/api/species/suggestion/route";
import { stub } from "../shelter-page/forwardStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

const post = (origin: string | null) =>
  new Request("http://web.test/api/species/suggestion", {
    method: "POST",
    headers: { host: "web.test", "content-type": "multipart/form-data; boundary=x", ...(origin ? { origin } : {}) },
    body: "--x--",
  });

test("the photo goes to POST /species/suggestion of the API, and the answer comes back", async () => {
  const body = JSON.stringify({ suggestion: { species: "cat", confidence: 0.97 } });
  const fetchMock = stub(new Response(body, { status: 200, headers: { "content-type": "application/json" } }));
  const result = await POST(post("http://web.test"));
  expect(await result.json()).toEqual({ suggestion: { species: "cat", confidence: 0.97 } });
  const [url, init] = fetchMock.mock.calls[0];
  expect([url, init?.method]).toEqual(["http://api.test/species/suggestion", "POST"]);
  expect(new TextDecoder().decode(init?.body as ArrayBuffer)).toBe("--x--");
});

test("a request from another origin gives 403 and does not call the API", async () => {
  const fetchMock = stub(new Response(null, { status: 200 }));
  expect((await POST(post("https://attacker.example"))).status).toBe(403);
  expect((await POST(post(null))).status).toBe(403);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("a 429 of the API stays a 429", async () => {
  stub(Response.json({ detail: "Too many requests" }, { status: 429 }));
  expect((await POST(post("http://web.test"))).status).toBe(429);
});
