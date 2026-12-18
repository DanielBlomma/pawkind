import { expect } from "@playwright/test";

import { expectNoAxeIssueInEachTheme as axe } from "../../b8/axeInEachTheme";
import { proof } from "../../b12t-proof";
import { downPort } from "../../b20t/down";
import { test } from "../../consoleErrors";
import { settingModes } from "../../pages";
import { storeSponsorship } from "./stored";
import { locales, texts } from "./texts";

const status = ".browse-count[role=status]";

// Criterion 1, error case: API_URL of the web app is the closed B20_API_DOWN_PORT.
test.skip(!downPort, "Only for the API down run.");

for (const locale of locales) {
  test(`B-54 k1 /${locale}: with the API down, the sponsor pages show the error of Discover and no amount`, async ({ page }) => {
    const t = texts[locale];
    await page.goto(`/${locale}`);
    await expect(page.locator(status)).toHaveText(t.loadError);
    await storeSponsorship(page);
    for (const path of ["sponsors", "sponsors/dashboard"]) {
      await page.goto(`/${locale}/${path}`);
      const main = page.getByRole("main");
      await expect(main.locator(status)).toHaveText(t.loadError);
      const box = await main.getByRole("button", { name: t.tryAgain }).boundingBox();
      expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
      await expect(main.getByRole("checkbox")).toHaveCount(0);
      await expect(main.locator(".campaign-progress-text")).toHaveCount(0);
      expect(await main.innerText()).not.toMatch(/RM\s*\d/);
      await proof(page, `k1-down-${path.replace("/", "-")}-${locale}`);
    }
  });

  test(`B-54 k1 /${locale}: the sponsor pages with the API down have no serious axe issue`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await storeSponsorship(page);
    for (const { storage } of settingModes) {
      for (const path of ["sponsors", "sponsors/dashboard"]) {
        await axe(page, `/${locale}/${path}`, storage);
        await expect(page.locator(status)).toHaveText(texts[locale].loadError);
      }
    }
  });
}
