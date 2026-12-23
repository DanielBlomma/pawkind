import { expect } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { test } from "../consoleErrors";

/**
 * B-51 criterion 1, design principle 1 of docs/design.md: "Each card and each campaign page starts with the animal:
 * the drawing, the name and the need." Each campaign card (li.pk-card.browse-card) starts with the picture of the animal.
 * The moderator review items (B-26) are cards too, but they are not campaign cards.
 */
test.use({ document404: true });

for (const path of prototypePages) {
  test(`/en${path}: each campaign card starts with the picture of the animal`, async ({ page }) => {
    await prepare(page);
    await page.goto(`/en${path}`);
    await expect(page.locator("main h1")).toBeVisible();
    const cards = await page.locator("main li.pk-card.browse-card").evaluateAll((list) =>
      list.map((card) => {
        // The picture is the first child, or it is first in the photo area (card-photo) of a Discover card.
        const first = card.firstElementChild;
        const photo = first?.classList.contains("card-photo") ? first.firstElementChild : first;
        return { card: card.querySelector("h2, h3, strong")?.textContent?.trim(), first: photo?.tagName };
      }),
    );
    expect(cards.filter((card) => card.first !== "IMG")).toEqual([]);
  });
}
