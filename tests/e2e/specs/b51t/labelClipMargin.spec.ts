import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { noLabel, openDecoded } from "./labelPage";

const narrowClip = '<span style="display: inline-block; vertical-align: top; white-space: nowrap; width: 1em; overflow: clip">Demo</span>';

// B-165: a narrow wrapper with overflow: clip cuts the word Demo. A clip margin that shows all of the word passes.
for (const width of [320, 390]) {
  test(`at ${width} CSS px the Demo label check follows overflow-clip-margin`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDecoded(page, "/en", "main .browse-card >> nth=1 >> img");
    expect(await page.evaluate(demoLabelFaults)).toEqual([]);
    const card = page.locator("main .browse-card").nth(1);
    const name = await card.locator("img").getAttribute("src");
    const label = card.locator(".demo-label");
    await label.evaluate((element, html) => (element.innerHTML = html), narrowClip);
    expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));
    await label.locator("span").evaluate((wrapper) => (wrapper.style.overflowClipMargin = "3em"));
    expect(await page.evaluate(demoLabelFaults)).toEqual([]);
  });
}
