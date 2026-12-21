// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { fetchCampaigns } from "../../lib/campaignApi";
import { noFilters } from "../../lib/campaigns";
import { stubFetch } from "./fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

const animal = { id: "a1", name: "Zed", species: "dog", image: "/demo/dog.svg" };
const shelter = { id: "s1", name: "Test Shelter", location: "johor" };
const item = { id: "zed-food", name: { en: "Food", ms: "Makanan" }, cause: "food", animal, shelter };

test("the list asks GET /campaigns with the locale and only the filters that have a value", async () => {
  const fetchMock = stubFetch(200, [item]);
  const views = await fetchCampaigns({ ...noFilters, query: "zed food", cause: "food" }, "ms");
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/campaigns?locale=ms&q=zed+food&cause=food");
  expect(fetchMock.mock.calls[0][1]).toMatchObject({ cache: "no-store" });
  expect(views).toEqual([{ campaign: { id: "zed-food", name: item.name, cause: "food" }, animal, shelter, labels: [] }]);
});

test.each([500, 422, 404])("a status %i gives null", async (status) => {
  stubFetch(status);
  expect(await fetchCampaigns(noFilters, "en")).toBeNull();
});

test("a network error or a timeout gives null", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new DOMException("timeout", "TimeoutError"))));
  expect(await fetchCampaigns(noFilters, "en")).toBeNull();
});
