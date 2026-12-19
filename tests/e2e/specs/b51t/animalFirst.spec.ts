import { expect } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";

/**
 * B-51 criterion 1, design principle 1 of docs/design.md: "Each card and each campaign page starts with the animal:
 * the drawing, the name and the need." Each campaign card (li.pk-card) starts with the picture of the animal.
 */
test.use({ document404: true });

for (const path of prototypePages) {
  test(`/en${path}: each campaign card starts with the picture of the animal`, async ({ page }) => {
    await prepare(page);
    await page.goto(`/en${path}`);
    await expect(page.locator("main h1")).toBeVisible();
    const cards = await page.locator("main li.pk-card").evaluateAll((list) =>
      list.map((card) => ({
        card: card.querySelector("h2, h3, strong")?.textContent?.trim(),
        first: card.firstElementChild?.tagName,
      })),
    );
    expect(cards.filter((card) => card.first !== "IMG")).toEqual([]);
  });
}
