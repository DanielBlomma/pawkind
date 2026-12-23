// @vitest-environment node
import { vi } from "vitest";

const forwarded = new Headers({ "x-forwarded-for": "198.51.100.1, 203.0.113.9" });
vi.mock("next/headers", () => ({ headers: async () => forwarded }));

import { afterEach, beforeEach, expect, test } from "vitest";

import { POST } from "../../app/api/events/route";
import { stubFetch } from "../campaign-api/fetchStub";

/** The shared value of the web server and the API. Each run makes a new one. */
const proof = crypto.randomUUID();

beforeEach(() => {
  vi.stubEnv("API_URL", "http://api.test");
  vi.stubEnv("WEB_SERVER_PROOF", proof);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const body = { kind: "click", campaignId: "milo-vaccines", session: "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b" };
const send = () => POST(new Request("http://web.test/api/events", { method: "POST", body: JSON.stringify(body) }));

/** SR-03: the API counts the events of each browser in the rate limit "event". */
test("an event goes to the API with the client address and the shared value", async () => {
  const fetchMock = stubFetch(204);
  await send();
  const sent = new Headers(fetchMock.mock.calls[0][1]?.headers);
  // The value is compared first, so that a failed test does not show it.
  const same = sent.get("X-Web-Server-Proof") === proof;
  expect([sent.get("X-Client-Address"), same]).toEqual(["203.0.113.9", true]);
});

test("a 429 of the API still gives 204 to the browser", async () => {
  const fetchMock = stubFetch(429);
  expect((await send()).status).toBe(204);
  expect(fetchMock).toHaveBeenCalledOnce();
});
