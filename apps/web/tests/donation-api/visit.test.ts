// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { stubFetch } from "../campaign-api/fetchStub";

const mocks = vi.hoisted(() => ({ headers: vi.fn() }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
const { recordDonation } = await import("../../lib/recordDonation");

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const key = "4f6c1a2b-3d4e-4f50-8a6b-7c8d9e0f1a2b";
const session = "0b9d6a4e-8f43-4c1e-9a55-3e6f1d2c7b80";
const answer = { reference: key, campaign_id: "milo-vaccines", amount: 20, method: "card", created_at: "2026-12-18T08:00Z", simulated: true };

function sent(fetchMock: ReturnType<typeof stubFetch>) {
  const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
  return ["X-Visit-Session", "X-Visit-IP", "User-Agent"].map((name) => headers.get(name));
}

test("the donation sends the tab id, the IP address and the user agent of the browser", async () => {
  mocks.headers.mockResolvedValue(new Headers({ "user-agent": "Firefox/133.0", "x-forwarded-for": "203.0.113.42" }));
  const fetchMock = stubFetch(201, answer);
  expect(await recordDonation("milo-vaccines", 20, "card", key, session)).toHaveProperty("receipt");
  expect(sent(fetchMock)).toEqual([session, "203.0.113.42", "Firefox/133.0"]);
});

test("no request headers or no tab id give no visit headers, and the donation succeeds", async () => {
  mocks.headers.mockRejectedValue(new Error("No request scope"));
  const fetchMock = stubFetch(201, answer);
  expect(await recordDonation("milo-vaccines", 20, "card", key, session)).toHaveProperty("receipt");
  expect(sent(fetchMock)).toEqual([null, null, null]);
  mocks.headers.mockResolvedValue(new Headers({ "user-agent": "Firefox/133.0" }));
  const second = stubFetch(201, answer);
  expect(await recordDonation("milo-vaccines", 20, "card", key)).toHaveProperty("receipt");
  expect(sent(second)).toEqual([null, null, null]);
});
