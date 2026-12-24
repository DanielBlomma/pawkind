import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { noLabel, openDecoded } from "./labelPage";

// B-131: a hidden Demo label of one Discover card gives a fault, also when the labels of the other cards stay visible.
for (const width of [320, 390]) {
  test(`at ${width} CSS px a Discover card with a hidden Demo label fails`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDecoded(page, "/en", "main .browse-card >> nth=1 >> img");
    expect(await page.evaluate(demoLabelFaults)).toEqual([]);
    const card = page.locator("main .browse-card").nth(1);
    const name = await card.locator("img").getAttribute("src");
    await card.locator(".demo-label").evaluate((label) => ((label as HTMLElement).style.visibility = "hidden"));
    expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));
  });
}
