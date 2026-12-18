import { beforeEach, expect, test, vi } from "vitest";

import { stubFetch } from "./campaign-api/fetchStub";
import { campaignMarker } from "./helpers/campaignMarker";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

test("the campaign page path asks the API, and a 404 of the API marks the id as unknown", async () => {
  const fetchMock = stubFetch(404);
  expect(await campaignMarker("/ms/campaigns/milo-vaccines")).toBe("1");
  expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/campaigns/milo-vaccines");
});

test("when the API fails, the proxy does not mark the id, so the page shows its load error", async () => {
  stubFetch(500);
  expect(await campaignMarker("/en/campaigns/milo-vaccines")).toBeNull();
});

test("the donation steps use the fixture and do not ask the API", async () => {
  const fetchMock = stubFetch(404);
  expect(await campaignMarker("/en/campaigns/milo-vaccines/donate/review")).toBeNull();
  expect(await campaignMarker("/en/campaigns/tompok-skin-treatment/donate")).toBe("1");
  expect(fetchMock).not.toHaveBeenCalled();
});
