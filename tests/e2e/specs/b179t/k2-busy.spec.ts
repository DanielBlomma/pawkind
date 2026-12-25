import { expect } from "@playwright/test";

import { tablePhoto } from "../b122t/see";
import { locales } from "../b12t";
import { shots, writeShots } from "../b144t/shots";
import { test } from "../consoleErrors";
import { expectBusy } from "../b179/step1";
import { expectPhotoAndTips, openForm } from "./parts";
import { endRead, holdReads } from "./reads";

// K2: the busy text is on the screen with no scroll while the photo loads, on a phone too, and then the tips replace it.
for (const locale of locales) {
  test(`${locale}: K2 a clear busy text shows until the tips show`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await holdReads(page);
    const parts = await openForm(page, locale);
    const { s } = parts;
    await expect(s.busy).toHaveCount(0);
    await s.input.setInputFiles(tablePhoto("p5-cage.jpg"));
    await expectBusy(s);
    await expect(s.busy).toBeInViewport({ ratio: 1 });
    const pictures = await shots(s, s.busy);
    await endRead(page, 0);
    await expectPhotoAndTips(parts, "p5-cage.jpg");
    writeShots(locale === "en" ? "k2" : "k2-ms", pictures);
  });
}
