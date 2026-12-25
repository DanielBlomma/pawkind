import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { openDecoded } from "./labelPage";

const box = "display: inline-block; vertical-align: top; white-space: nowrap";

/** The content of one Discover card label that shows all of the word Demo (B-165). The check must accept it. */
const visible: Record<string, string> = {
  "a large wrapper with overflow hidden": `<span data-wrap style="${box}; width: 10em; height: 3em; overflow: hidden">Demo</span>`,
  "an extra word that a wrapper cuts": `Demo<span style="${box}; height: 1em; overflow: hidden"><span style="position: relative; top: -2em">extra</span></span>`,
  "an absolute span that a static wrapper does not clip": `<span style="${box}; width: 0; height: 0; overflow: hidden"><span style="position: absolute">Demo</span></span>`,
  "a display contents span": '<span style="display: contents">Demo</span>',
};

for (const width of [320, 390]) {
  for (const [what, html] of Object.entries(visible)) {
    test(`at ${width} CSS px a Discover card label with ${what} passes`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDecoded(page, "/en", "main .browse-card >> nth=1 >> img");
      expect(await page.evaluate(demoLabelFaults)).toEqual([]);
      const label = page.locator("main .browse-card").nth(1).locator(".demo-label");
      await label.evaluate((element, text) => (element.innerHTML = text), html);
      expect(await label.evaluate((element) => element.checkVisibility() && element.getBoundingClientRect().height)).toBeGreaterThan(1);
      expect(await page.evaluate(demoLabelFaults)).toEqual([]);
    });
  }
}
