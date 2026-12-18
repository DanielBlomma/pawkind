import { expect } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { eachTheme, watchRequests } from "../b51/requests";
import { test } from "../consoleErrors";
import { locales } from "../pages";

/**
 * B-51 criterion 7 at a phone width: no page loads a font, a script or an image from another host.
 * specs/b51/external.spec.ts checks 1280 CSS px. A media query or a responsive image can load other files on a phone.
 */
test.use({ document404: true });

for (const width of [390, 320]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 800 } });

    for (const locale of locales) {
      for (const path of prototypePages) {
        test(`/${locale}${path} loads nothing from another host, in each theme`, async ({ page, baseURL }) => {
          const { external, pending } = watchRequests(page, new URL(baseURL ?? "").origin);
          const types = new Set<string>();
          page.on("request", (request) => types.add(request.resourceType()));
          await prepare(page);
          await page.goto(`/${locale}${path}`);
          await expect(page.locator("main h1")).toBeVisible();
          await eachTheme(page, pending);
          expect(external).toEqual([]);
          // The page loaded its own scripts and the font, so the watch saw the requests.
          expect([...types]).toEqual(expect.arrayContaining(["document", "script", "font"]));
        });
      }
    }
  });
}
