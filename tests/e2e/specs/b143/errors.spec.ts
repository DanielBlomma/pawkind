import { expect, test, type Route } from "@playwright/test";

import { make } from "./make";
import { serveModules } from "./modules";
import { stubCampaign, stubPhoto } from "./stub";

/** B-143: no image without the public campaign, its photo or the fonts. A failed request logs a console error here. */
test.beforeEach(async ({ page }) => {
  await serveModules(page);
  await page.goto("/en/help");
});

test("an unknown campaign is not found", async ({ page }) => {
  for (const id of ["no-such-campaign", "../campaigns", ".."]) {
    expect(await make(page, id, "square", "en")).toEqual({ result: "not-found", drawn: [] });
  }
});

const none = { result: "null", drawn: [] };

test("an API that fails or gives a bad answer gives an error", async ({ page }) => {
  for (const answer of [
    (route: Route) => route.fulfill({ status: 502, json: {} }),
    (route: Route) => route.fulfill({ json: {} }),
    (route: Route) => route.abort(),
  ]) {
    await page.route("**/api/campaigns/test", answer);
    expect(await make(page, "test", "square", "en")).toEqual(none);
  }
});

test("a photo that fails or is not an image gives an error, never an image without it", async ({ page }) => {
  await stubCampaign(page, {});
  for (const answer of [
    (route: Route) => route.fulfill({ status: 404 }),
    (route: Route) => route.fulfill({ contentType: "image/png", body: "no image" }),
    (route: Route) => route.abort(),
  ]) {
    await page.route("**/test-photo", answer);
    expect(await make(page, "test", "vertical", "en")).toEqual(none);
  }
  await stubPhoto(page, { type: "image/png", width: 40, height: 40 });
  expect((await make(page, "test", "vertical", "en")).result).toBe("image");
});
