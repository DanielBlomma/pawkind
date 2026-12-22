// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { POST } from "../../app/api/events/route";
import { stubFetch } from "../campaign-api/fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const session = "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b";
const agent = "Mozilla/5.0 (X11; Linux x86_64) Firefox/133.0";
const browser = { "user-agent": agent, "x-forwarded-for": "203.0.113.42, 10.0.0.1" };

function send(body: unknown) {
  return POST(new Request("http://web.test/api/events", { method: "POST", body: JSON.stringify(body), headers: browser }));
}

test("an event goes to the API with the tab id, the first forwarded IP address and the user agent", async () => {
  const fetchMock = stubFetch(204);
  expect((await send({ kind: "share", campaignId: "milo-vaccines", session })).status).toBe(204);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("http://api.test/events");
  expect(JSON.parse(String(init?.body))).toEqual({ kind: "share", campaign_id: "milo-vaccines" });
  const headers = new Headers(init?.headers);
  expect([headers.get("X-Visit-Session"), headers.get("X-Visit-IP"), headers.get("User-Agent")]).toEqual([
    session,
    "203.0.113.42",
    agent,
  ]);
});

test.each([
  ["another kind", { kind: "donation", campaignId: "milo-vaccines", session }],
  ["no campaign", { kind: "click", session }],
  ["a session that is not a uuid", { kind: "click", campaignId: "milo-vaccines", session: "x\ny" }],
])("%s sends nothing and gives 204", async (_, body) => {
  const fetchMock = stubFetch(204);
  expect((await send(body)).status).toBe(204);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("no API answer still gives 204", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
  expect((await send({ kind: "click", campaignId: "milo-vaccines", session })).status).toBe(204);
});
