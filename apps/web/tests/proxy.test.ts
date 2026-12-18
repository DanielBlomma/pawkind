import { beforeEach, expect, test, vi } from "vitest";

import { routing } from "../i18n/routing";
import { campaignNotFoundHeader } from "../lib/not-found";
import { config } from "../proxy";
import { stubFetch } from "./campaign-api/fetchStub";
import { campaignMarker } from "./helpers/campaignMarker";

beforeEach(() => vi.stubEnv("API_URL", "http://api.test"));

test("the locale matcher of the proxy has the same locales as the routing", () => {
  expect(config.matcher).toContain(`/(${routing.locales.join("|")})/:path*`);
});

// The API knows no campaign in these tests, so only the sub paths use the fixture.
test.each([
  "/en/campaigns/unknown",
  "/ms/campaigns/unknown/donate",
  "/en/campaigns/milo-vaccines.",
  // B-47: a bad percent encoding. Without the marker, the server gave HTTP 500.
  "/en/campaigns/%ZZ",
  "/ms/campaigns/%E0%A4%A/donate",
])("the proxy marks %s as an unknown campaign", async (path) => {
  stubFetch(404);
  expect(await campaignMarker(path)).toBe("1");
});

test.each(["/en/campaigns/milo-vaccines", "/ms/campaigns/milo-vaccines/donate", "/en/xx", "/en"])(
  "the proxy does not mark %s, also when the browser sends the header",
  async (path) => {
    stubFetch(200);
    expect(await campaignMarker(path, { headers: { [campaignNotFoundHeader]: "1" } })).toBeNull();
  },
);
