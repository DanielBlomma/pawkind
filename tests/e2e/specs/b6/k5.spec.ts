import { expect } from "@playwright/test";

import { allOn, allOnAttributes, pages } from "./data";
import { test } from "./fixture";
import { attributes, shot } from "./page";
import { reflow } from "./reflow";

for (const viewport of [
  { name: "320", width: 320, height: 640, deviceScaleFactor: 1 },
  // A 1280x720 screen at 200% zoom: 640x360 CSS px with 2 device pixels for each CSS px.
  { name: "1280-zoom-200", width: 640, height: 360, deviceScaleFactor: 2 },
  { name: "390", width: 390, height: 844, deviceScaleFactor: 1 },
]) {
  test.describe(`K5 ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: viewport.deviceScaleFactor });

    for (const mode of [
      { name: "standard", storage: {} },
      { name: "all settings on", storage: allOn },
    ]) {
      for (const locale of ["en", "ms"] as const) {
        test(`/${locale} pages: no horizontal scroll, no cut content and no overlap (${mode.name})`, async ({ page }) => {
          await page.addInitScript((values) => {
            for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
          }, mode.storage);
          for (const path of pages) {
            await page.goto(`/${locale}${path}`);
            expect(await attributes(page)).toEqual(mode.name === "standard" ? {} : allOnAttributes);
            expect(await reflow(page), `/${locale}${path}`).toEqual({ scroll: 0, outside: [], cut: [], overlaps: [] });
            if (path === "/settings" && locale === "en" && mode.name !== "standard") {
              await shot(page, viewport.name === "1280-zoom-200" ? "k5-1280" : `k5-${viewport.name}`);
            }
          }
        });
      }
    }
  });
}
