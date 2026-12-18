import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { receiptRef } from "../steps";
import { locales } from "../../b43-tester/share";

// B-43 K4 keeps a rule that was true before: the donation flow loads nothing from another host.
// This test does not need the share action, so it passes on the base and fails when a page adds a social pixel.
for (const l of locales) {
  test(`B-43 K4 /${l} from Confirm to the receipt, every request goes to the app and no element loads an external URL`, async ({ page }) => {
    const urls: string[] = [];
    page.on("request", (request) => urls.push(request.url()));
    await page.goto(`/${l}/campaigns/milo-vaccines/donate/review?amount=20`);
    await page.waitForLoadState("networkidle");
    await page.locator("main form button").click();
    await receiptRef(page);
    await expect(page.locator("main h1")).toBeVisible();
    await page.waitForLoadState("networkidle");
    const origin = new URL(page.url()).origin;
    expect(urls.filter((url) => !url.startsWith(`${origin}/`) && !url.startsWith("data:"))).toEqual([]);
    const external = await page.locator("script[src], img, iframe, link[href], source, video, audio, object, embed").evaluateAll((all) => {
      const found: string[] = [];
      for (const e of all) {
        for (const a of ["src", "href", "srcset", "data", "poster"]) if (/(^|\s|,)(https?:)?\/\//.test(e.getAttribute(a) ?? "")) found.push(e.outerHTML);
      }
      return found;
    });
    expect(external).toEqual([]);
  });
}
