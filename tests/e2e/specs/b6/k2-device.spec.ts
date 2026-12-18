import { expect } from "@playwright/test";

import { pages, widths } from "./data";
import { test } from "./fixture";
import { motionOnPage, testAnimation } from "./motion";
import { attributes, shot } from "./page";

for (const viewport of widths) {
  test.describe(`${viewport.width} CSS px`, () => {
    test.use({ viewport });

    test.describe("a device with prefers-reduced-motion", () => {
      test.use({ reducedMotion: "reduce" });

      test("K2: the app shows no animation and the setting shows the device choice", async ({ page }) => {
        await page.goto("/en/settings");
        await expect(page.getByRole("checkbox", { name: "Reduced motion" })).toBeChecked();
        expect((await attributes(page)).motion).toBe("reduce");
        await shot(page, `k2-${viewport.width}`);

        for (const locale of ["en", "ms"]) {
          for (const path of pages) {
            await page.goto(`/${locale}${path}`);
            expect(await motionOnPage(page), `/${locale}${path}`).toEqual({ moving: [], animations: 0, scroll: "auto" });
            expect(await testAnimation(page), `/${locale}${path}`).toEqual({ animation: "none", transition: "0s", running: 0 });
          }
        }
      });
    });
  });
}
