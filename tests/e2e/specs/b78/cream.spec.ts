import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, saveReceipt } from "../pages";
import { discoverLook } from "./creamDiscover";
import { expectCreamLook } from "./creamExpect";
import { pageLook } from "./creamPage";

// B-78 T3: the campaign page and the donation flow have the look of the Discover cream list.
const flow = [
  { name: "campaign", path: "/campaigns/milo-vaccines", buttons: "primary" },
  { name: "amount", path: "/campaigns/milo-vaccines/donate", buttons: "primary" },
  { name: "review", path: "/campaigns/milo-vaccines/donate/review?amount=20", buttons: "primary" },
  { name: "receipt", path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST", buttons: "secondary" },
] as const;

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
          await expect(page.locator(`main .pk-button--${buttons}`).first()).toBeEnabled();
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
