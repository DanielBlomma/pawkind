import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, saveReceipt } from "../pages";
import { discoverLook } from "./creamDiscover";
import { expectCreamLook } from "./creamExpect";
import { pageLook } from "./creamPage";

// B-78: the campaign page and the donation flow (T3), and the sponsor pages (T4) have the look of the Discover cream
// list. buttons: the kind of button that the page must show. A page without a button waits for its heading.
const flow: { name: string; path: string; buttons?: "primary" | "secondary" }[] = [
  { name: "campaign", path: "/campaigns/milo-vaccines", buttons: "primary" },
  { name: "amount", path: "/campaigns/milo-vaccines/donate", buttons: "primary" },
  { name: "review", path: "/campaigns/milo-vaccines/donate/review?amount=20", buttons: "primary" },
  { name: "receipt", path: "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST", buttons: "secondary" },
  { name: "sponsor discovery", path: "/sponsors", buttons: "primary" },
  { name: "sponsor review", path: "/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500", buttons: "primary" },
  { name: "sponsor confirmation", path: "/sponsors/confirmation?ref=SIM-PAGE-TEST" },
  { name: "sponsor dashboard", path: "/sponsors/dashboard" },
  { name: "sponsor info", path: "/campaigns/milo-vaccines/sponsor" },
];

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
