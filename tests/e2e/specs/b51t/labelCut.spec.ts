import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { noLabel, openDecoded } from "./labelPage";

const box = "display: inline-block; vertical-align: top; white-space: nowrap";
const narrowClip = `<span style="${box}; width: 1em; overflow: clip">Demo</span>`;

/** The style and the content of one Discover card label that hide or cut the word Demo (B-165). */
const changes: Record<string, [string, string]> = {
  "a wrapper that cuts across the letters": ["", `<span style="${box}; height: 0.5em; overflow: hidden">Demo</span>`],
  "a narrow wrapper that cuts the end of the word": ["", `<span style="${box}; width: 1.5em; overflow: hidden">Demo</span>`],
  "a narrow clip wrapper": ["", narrowClip],
  "opacity 0 on the label": ["opacity: 0", "Demo"],
};

for (const width of [320, 390]) {
  for (const [what, [style, html]] of Object.entries(changes)) {
    test(`at ${width} CSS px a Discover card label with ${what} fails`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDecoded(page, "/en", "main .browse-card >> nth=1 >> img");
      expect(await page.evaluate(demoLabelFaults)).toEqual([]);
      const card = page.locator("main .browse-card").nth(1);
      const name = await card.locator("img").getAttribute("src");
      const label = card.locator(".demo-label");
      await label.evaluate((element, [css, text]) => {
        element.setAttribute("style", css);
        element.innerHTML = text;
      }, [style, html]);
      expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));
      if (html !== narrowClip) return;
      // The same wrapper with a clip margin that shows all of the word passes.
      await label.locator("span").evaluate((wrapper) => (wrapper.style.overflowClipMargin = "3em"));
      expect(await page.evaluate(demoLabelFaults)).toEqual([]);
    });
  }
}
