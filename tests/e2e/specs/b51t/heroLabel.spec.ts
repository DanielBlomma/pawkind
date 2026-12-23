import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";

/** In the browser: waits until each image of the page is decoded. */
const decodeImages = () => Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)));

// B-131: the image check finds the Demo label above the hero card of the campaign page, and fails without it.
for (const width of [320, 390]) {
  test(`at ${width} CSS px the campaign photo has the visible Demo label above its card`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/en/campaigns/milo-vaccines");
    await expect(page.locator("main .campaign-image")).toBeVisible();
    await page.evaluate(decodeImages);
    expect(await page.evaluate(demoLabelFaults)).toEqual([]);

    // Negative case: without a visible Demo label, the check gives the fault.
    await page.locator("main h1 ~ .demo-label").evaluate((label) => ((label as HTMLElement).style.display = "none"));
    expect(await page.evaluate(demoLabelFaults)).toEqual([expect.stringMatching(/has no visible Demo label$/)]);
  });
}
