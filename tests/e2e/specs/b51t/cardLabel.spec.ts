import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { cutText, noLabel, openDecoded } from "./labelPage";

/** Changes of the Demo label of one Discover card. Each leaves the photo without a visible Demo label. */
const changes: Record<string, (label: HTMLElement, html: string) => void> = {
  "a hidden Demo label": (label) => (label.style.visibility = "hidden"),
  "an empty Demo label": (label) => (label.textContent = ""),
  "a label with another text": (label) => (label.textContent = "Verified need"),
  "a label whose text a child wrapper cuts": (label, html) => (label.innerHTML = html),
};

// B-131: a Discover card with one of the changes gives a fault, also when the labels of the other cards stay visible.
for (const width of [320, 390]) {
  for (const [what, change] of Object.entries(changes)) {
    test(`at ${width} CSS px a Discover card with ${what} fails`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openDecoded(page, "/en", "main .browse-card >> nth=1 >> img");
      expect(await page.evaluate(demoLabelFaults)).toEqual([]);
      const card = page.locator("main .browse-card").nth(1);
      const name = await card.locator("img").getAttribute("src");
      await card.locator(".demo-label").evaluate(change, cutText);
      expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));
    });
  }
}
