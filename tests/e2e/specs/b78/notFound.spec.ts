import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales } from "../pages";
import { expectLookOf, reference } from "./creamCheck";

// The two not-found pages are 404 documents. consoleErrors removes only the native 404 message of each document.
test.use({ document404: true });

/** B-78 T6: an unknown address and an unknown campaign give a 404 page with the look of the Discover cream list. */
const paths = ["/no-such-page", "/campaigns/no-such-campaign"];

for (const width of [1280, 390]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const locale of locales) {
      for (const path of paths) {
        test(`/${locale}${path} is a 404 page with the look of the Discover cream list`, async ({ page }) => {
          const discover = await reference(page);
          const response = await page.goto(`/${locale}${path}`);
          expect(response?.status()).toBe(404);
          await expectLookOf(page, discover);
        });
      }
    }
  });
}
