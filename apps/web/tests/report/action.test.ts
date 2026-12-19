// @vitest-environment node
import { beforeEach, expect, test, vi } from "vitest";

import { reportCampaign } from "../../lib/reportCampaign";
import { reply } from "../moderation/reply";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

/** B-26: only 204 is a sent report. A 404 (the campaign is not published now) and all else are not. */
test.each([
  [204, true],
  [404, false],
  [422, false],
  [500, false],
  [200, false],
] as const)("the answer %i gives %s", async (status, result) => {
  reply(status);
  expect(await reportCampaign("milo-vaccines", "duplicate", "")).toBe(result);
});

test("no answer gives false", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
  expect(await reportCampaign("milo-vaccines", "other", "x")).toBe(false);
});

test("the request has the reason and the trimmed note, and no note when it is empty", async () => {
  const fetchMock = reply(204);
  await reportCampaign("a/b", "photo_not_own", "  From a stock site.  ");
  await reportCampaign("milo-vaccines", "wrong_facts", "   ");
  const [[url, init], [, empty]] = fetchMock.mock.calls;
  expect(url).toBe("http://api.test/campaigns/a%2Fb/reports");
  expect(init?.method).toBe("POST");
  expect(JSON.parse(String(init?.body))).toEqual({ reason: "photo_not_own", note: "From a stock site." });
  expect(JSON.parse(String(empty?.body))).toEqual({ reason: "wrong_facts" });
});
