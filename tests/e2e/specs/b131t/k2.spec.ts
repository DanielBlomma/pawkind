import { expect } from "@playwright/test";

import { demoLabelFaults } from "../b51t/demoLabels";
import { noLabel, openDecoded } from "../b51t/labelPage";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { cases, otherPhoto } from "./cases";
import { cutState } from "./cutState";

const label = "main h1 ~ .demo-label";
const photo = "main .campaign-image";

// B-131 K2: the B-51 Demo label check reports the campaign photo when the photo has no visible Demo label of its own.
for (const locale of locales) {
  for (const width of [320, 390]) {
    for (const [name, change] of Object.entries(cases)) {
      test(`/${locale} at ${width} CSS px: ${name}, so the check reports the photo`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await openDecoded(page, `/${locale}/campaigns/milo-vaccines`, photo);
        expect(await page.evaluate(demoLabelFaults)).toEqual([]);
        const src = await page.locator(photo).getAttribute("src");
        const html = otherPhoto(src?.includes("dog") ? "/demo/cat.svg" : "/demo/dog.svg");

        const target = await page.locator(label).elementHandle();
        await target?.evaluate(change, html);
        if (name.includes("cuts")) expect(await target?.evaluate(cutState)).toEqual({ height: true, before: true, cut: true });
        await expect(page.locator(photo)).toBeVisible();
        await page.locator("main img").evaluateAll((images) => Promise.all(images.map((image) => (image as HTMLImageElement).decode())));
        expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(src));
      });
    }
  }
}
