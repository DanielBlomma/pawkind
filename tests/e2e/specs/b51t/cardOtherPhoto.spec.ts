import { expect } from "@playwright/test";

import { otherPhoto } from "../b131t/cases";
import { test } from "../consoleErrors";
import { demoLabelFaults } from "./demoLabels";
import { noLabel, openDecoded } from "./labelPage";

// B-131: the label of a second photo in the photo block of a Discover card does not count for the photo of the card.
for (const width of [320, 390]) {
  test(`at ${width} CSS px a Discover card with only the label of a second photo in its photo block fails`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openDecoded(page, "/en", "main .browse-card >> nth=1 >> img");
    const card = page.locator("main .browse-card").nth(1);
    const name = await card.locator("img").getAttribute("src");
    const html = otherPhoto(name?.includes("dog") ? "/demo/cat.svg" : "/demo/dog.svg");
    await card.locator(".card-photo").evaluate((block, html) => {
      block.insertAdjacentHTML("beforeend", html);
      block.querySelector(":scope > .card-labels")?.remove();
    }, html);
    expect(await page.evaluate(demoLabelFaults)).toEqual(noLabel(name));
  });
}
