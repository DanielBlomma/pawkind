import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { noLabel, openDecoded } from "./labelPage";

const otherPhoto = '<div class="card-photo"><div class="card-labels"><p class="demo-label">Demo</p></div></div>';

// B-131: the check finds the Demo label above the hero card, and fails without it or with only a label of another photo.
for (const width of [320, 390]) {
  test(`at ${width} CSS px the campaign photo has the visible Demo label above its card`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDecoded(page, "/en/campaigns/milo-vaccines", "main .campaign-image");
    expect(await page.evaluate(demoLabelFaults)).toEqual([]);
    const name = await page.locator("main .campaign-image").getAttribute("src");

    await page.locator("main h1 ~ .demo-label").evaluate((label) => ((label as HTMLElement).style.display = "none"));
    expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));

    // A visible label of another photo in the hero card does not count.
    await page.locator("main .pk-card:has(.campaign-image)").evaluate((card, html) => card.insertAdjacentHTML("beforeend", html), otherPhoto);
    expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));
  });
}
