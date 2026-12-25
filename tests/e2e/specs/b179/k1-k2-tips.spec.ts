import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales, stepText } from "../b12t";
import { proof } from "../b12t-proof";
import { test } from "../consoleErrors";
import { phonePhoto } from "./phone";
import { expectTips, step1 } from "./step1";

for (const locale of locales) {
  for (const width of [1280, 390]) {
    // K1: the tips are next to the preview on a desktop, and under it on a phone.
    test(`${locale} ${width}: K1 the preview and the tips show in step 1 with no save`, async ({ page }) => {
      const s = step1(page, locale);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/shelters/new`);
      await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
      await expectTips(s, "p5-cage.jpg");
      await expect(s.main.locator("h1")).toContainText(stepText(locale, 1));
      const [photo, tips] = [(await s.preview.boundingBox())!, (await s.tips.boundingBox())!];
      if (width === 1280) expect([tips.x >= photo.x + photo.width, tips.y < photo.y + photo.height]).toEqual([true, true]);
      else expect(tips.y).toBeGreaterThanOrEqual(photo.y + photo.height);
      await proof(page, locale === "en" ? "k1" : "k1-ms", [width]);
    });
  }

  // K2: from the selection of a 12-megapixel photo to the tips on the screen, with no stub.
  test(`${locale}: K2 the tips of a normal phone photo show within 5 seconds`, async ({ page }) => {
    const s = step1(page, locale);
    await page.goto(`/${locale}/shelters/new`);
    const photo = await phonePhoto(page);
    expect(photo.buffer.length).toBeGreaterThan(3_000_000);
    const start = Date.now();
    await s.input.setInputFiles(photo);
    await expectTips(s, photo.name);
    const ms = Date.now() - start;
    test.info().annotations.push({ type: "ms", description: String(ms) });
    expect(ms).toBeLessThan(5000);
    await proof(page, locale === "en" ? "k2" : "k2-ms");
  });
}
