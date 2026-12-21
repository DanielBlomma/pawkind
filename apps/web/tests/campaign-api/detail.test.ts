// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { fetchCampaign } from "../../lib/campaignApi";
import { stubFetch } from "./fetchStub";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));
afterEach(() => vi.unstubAllGlobals());

test("the detail asks GET /campaigns/{id} with the encoded id and gives a view", async () => {
  const animal = { id: "a1", name: "Zed", species: "dog", image: "/demo/dog.svg" };
  const shelter = { id: "s1", name: "Test Shelter", location: "johor" };
  const fetchMock = stubFetch(200, { id: "a b", story: { en: "S", ms: "S" }, animal, shelter });
  const view = await fetchCampaign("a b");
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/campaigns/a%20b");
  expect(view).toEqual({ campaign: { id: "a b", story: { en: "S", ms: "S" } }, animal, shelter, labels: [] });
});

test("404 gives not-found, and other errors give null", async () => {
  stubFetch(404, { detail: "Campaign not found" });
  expect(await fetchCampaign("draft-id")).toBe("not-found");
  stubFetch(503);
  expect(await fetchCampaign("milo-vaccines")).toBeNull();
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
  expect(await fetchCampaign("milo-vaccines")).toBeNull();
});

test.each([".", ".."])("the id %s is not found without a request, because it changes the path", async (id) => {
  const fetchMock = stubFetch(200);
  expect(await fetchCampaign(id)).toBe("not-found");
  expect(fetchMock).not.toHaveBeenCalled();
});
