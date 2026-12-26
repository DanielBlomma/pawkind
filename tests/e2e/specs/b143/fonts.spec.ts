import { expect, test } from "@playwright/test";

import { make } from "./make";
import { serveModules } from "./modules";
import { stubCampaign } from "./stub";

/** B-143: the image never has a different font in silence. */
test("a font of the app that does not load gives an error", async ({ page }) => {
  await page.route(/\.woff2/, (route) => route.abort());
  await serveModules(page);
  await page.goto("/en/help");
  await stubCampaign(page, { image: "/demo/cat.svg" });
  expect(await make(page, "test", "square", "en")).toEqual({ result: "null", drawn: [] });
});
