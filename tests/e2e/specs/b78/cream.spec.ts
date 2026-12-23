import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, saveReceipt } from "../pages";
import { discoverLook } from "./creamDiscover";
import { expectCreamLook } from "./creamExpect";
import { flow } from "./creamFlow";
import { pageLook } from "./creamPage";

async function reference(page: Page) {
  await page.goto("/en");
  await expect(page.locator(".list-chip[aria-pressed=true]")).toBeEnabled();
  return page.evaluate(discoverLook);
}

for (const width of [1280, 390]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const locale of locales) {
      for (const { name, path, buttons } of flow) {
        test(`/${locale} ${name} has the look of the Discover cream list`, async ({ page }) => {
          const discover = await reference(page);
          await saveReceipt(page);
          await page.goto(`/${locale}${path}`);
          const ready = buttons ? page.locator(`main .pk-button--${buttons}`).first() : page.locator("main h1");
          await expect(ready).toBeEnabled();
          if (name === "amount") {
            await page.locator('main input[value="other"]').check();
            await expect(page.locator("main .pk-input")).toHaveCSS("background-color", discover.card.background);
          }
          expectCreamLook(await page.evaluate(pageLook), discover, buttons);
        });
      }
    }
  });
}
