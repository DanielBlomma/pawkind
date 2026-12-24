import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { cutText, noLabel, openDecoded } from "./labelPage";

const label = "main h1 ~ .demo-label";
const photo = "main .campaign-image";

// B-131: only the visible text of the label counts. A hidden word Demo fails; a hidden extra word does not.
for (const width of [320, 390]) {
  test(`at ${width} CSS px the check reads only the visible text of the Demo label`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDecoded(page, "/en/campaigns/milo-vaccines", photo);
    const name = await page.locator(photo).getAttribute("src");

    await page.locator(label).evaluate((element) => (element.innerHTML = '<span style="opacity: 0">Demo</span>'));
    expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));

    await page.locator(label).evaluate((element) => (element.innerHTML = 'Demo<span style="opacity: 0"> extra</span>'));
    expect(await page.evaluate(demoLabelFaults)).toEqual([]);

    // The word Demo that a child wrapper cuts is not visible.
    await page.locator(label).evaluate((element, html) => (element.innerHTML = html), cutText);
    expect(await page.locator(label).evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(1);
    expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));
  });
}
