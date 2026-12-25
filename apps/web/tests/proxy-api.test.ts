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

const steps = ["/donate", "/donate/review", "/donate/receipt", "/sponsor", "/update"];

// B-194: the API decides for each step too: a campaign of a member, and a demo campaign that is not public now.
test.each(steps)("the step %s asks the API: 200 of a member campaign gives no mark, 404 of a demo campaign gives it", async (step) => {
  const known = stubFetch(200);
  expect(await campaignMarker(`/en/campaigns/kiki-campaign-1a2b3c4d${step}`)).toBeNull();
  expect(known.mock.calls[0][0]).toBe("http://api.test/campaigns/kiki-campaign-1a2b3c4d");
  stubFetch(404);
  expect(await campaignMarker(`/ms/campaigns/milo-vaccines${step}`)).toBe("1");
});

test.each(steps)("when the API fails, the proxy does not mark the step %s", async (step) => {
  stubFetch(503);
  expect(await campaignMarker(`/en/campaigns/kiki-campaign-1a2b3c4d${step}`)).toBeNull();
});
