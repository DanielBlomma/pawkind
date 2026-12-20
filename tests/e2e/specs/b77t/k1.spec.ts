import { expect } from "@playwright/test";

import { takePictures } from "../proofSteps";
import { test } from "../consoleErrors";
import { expectNoRabbit } from "./rabbit";

/** B-77 K1: no page of the demo shows a rabbit, in en and in ms. Coco is a dog and Putih is a cat. */
const pages = ["", "/campaigns/coco-food", "/campaigns/putih-food", "/shelters", "/shelters/demo", "/sponsors", "/sponsors/dashboard", "/help"];

for (const locale of ["en", "ms"]) {
  for (const path of pages) {
    test(`K1 /${locale}${path} has no rabbit and no arnab`, async ({ page }) => {
      await page.goto(`/${locale}${path}`);
      await expectNoRabbit(page);
    });
  }

  test(`K1 /${locale}: the drawings of Coco and Putih are a dog and a cat`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/coco-food`);
    await expect(page.getByRole("main").locator('img[src="/demo/dog.svg"]')).toHaveCount(1);
    if (locale === "en") await takePictures(page, "k1");
    await page.goto(`/${locale}/campaigns/putih-food`);
    await expect(page.getByRole("main").locator('img[src="/demo/cat.svg"]')).toHaveCount(1);
    await page.goto(`/${locale}`);
    await expect(page.locator('img[src*="rabbit"]')).toHaveCount(0);
  });
}
