// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { fetchDashboardDonations } from "../../lib/shelterApi";
import { stubFetch } from "../campaign-api/fetchStub";
import { published, twoDonations } from "./data";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const url = (id: string) => `http://api.test/shelters/paws-haven-kl/campaigns/${id}/donations`;

test("the dashboard asks the donations of each published campaign of paws-haven-kl", async () => {
  const fetchMock = stubFetch(200, twoDonations);
  const data = await fetchDashboardDonations("paws-haven-kl");
  expect(fetchMock.mock.calls.map((call) => call[0])).toEqual(published.map((campaign) => url(campaign.id)));
  expect(fetchMock.mock.calls.every((call) => call[1]?.signal instanceof AbortSignal)).toBe(true);
  expect(data).toEqual(Object.fromEntries(published.map((campaign) => [campaign.id, twoDonations])));
});

// One failed request is enough for the error.
test.each([
  ["404", () => new Response("{}", { status: 404 })],
  ["503", () => new Response("{}", { status: 503 })],
  ["a timeout", () => Promise.reject(new DOMException("The operation timed out.", "TimeoutError"))],
  ["no connection", () => Promise.reject(new TypeError("fetch failed"))],
])("%s for one campaign gives null", async (_name, fail) => {
  const last = url(published.at(-1)!.id);
  const ok = () => new Response(JSON.stringify(twoDonations), { status: 200 });
  vi.stubGlobal("fetch", vi.fn(async (target: string) => (target === last ? fail() : ok())));
  expect(await fetchDashboardDonations("paws-haven-kl")).toBeNull();
});
