import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { receiptRef } from "../steps";
import { box, locales, messages } from "../../b43-tester/share";
import { stubShare } from "../../b43-tester/stub";

// All elements that can load a script, a pixel, a frame or a connection, except the three share links.
const loaders = "script[src], img, iframe, link[href], source, video, audio, object, embed, image";

for (const l of locales) {
  for (const native of [false, true]) {
    test(`B-43 K4 /${l} from Confirm to the receipt, no social network script or pixel loads, ${native ? "with" : "without"} the Web Share API`, async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      if (native) await stubShare(page);
      const urls: string[] = [];
      page.on("request", (request) => urls.push(request.url()));
      await page.goto(`/${l}/campaigns/milo-vaccines/donate/review?amount=20`);
      await page.waitForLoadState("networkidle");
      await page.locator("main form button").click();
      await receiptRef(page);
      const t = messages[l];
      await box(page).getByRole("button", { name: native ? t.share : t.copyLink }).click();
      await expect(box(page).getByRole(native ? "button" : "link")).toHaveCount(native ? 1 : 3);
      await page.waitForLoadState("networkidle");
      const origin = new URL(page.url()).origin;
      expect(urls.filter((url) => !url.startsWith(`${origin}/`) && !url.startsWith("data:"))).toEqual([]);
      const external = await page.locator(loaders).evaluateAll((all) => {
        const found: string[] = [];
        for (const e of all) {
          for (const a of ["src", "href", "srcset", "data", "poster"]) if (/(^|\s|,)(https?:)?\/\//.test(e.getAttribute(a) ?? "")) found.push(e.outerHTML);
        }
        return found;
      });
      expect(external).toEqual([]);
    });
  }
}
