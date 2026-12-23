import { expect } from "@playwright/test";

import { prepare } from "../b16/prototypePages";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { expectLookOf, reference } from "./creamCheck";
import { flow } from "./creamFlow";
import { other } from "./creamOther";

for (const width of [1280, 390]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const locale of locales) {
      for (const { name, path, buttons } of [...flow, ...other]) {
        test(`/${locale} ${name} has the look of the Discover cream list`, async ({ page }) => {
          const discover = await reference(page);
          await prepare(page);
          await page.goto(`/${locale}${path}`);
          if (name === "amount") {
            await expect(page.locator(`main .pk-button--${buttons}`).first()).toBeEnabled();
            await page.locator('main input[value="other"]').check();
            await expect(page.locator("main .pk-input")).toHaveCSS("background-color", discover.card.background);
          }
          await expectLookOf(page, discover, buttons);
        });
      }
    }
  });
}
