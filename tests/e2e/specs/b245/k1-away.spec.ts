import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { panelOf, stories } from "../b180/suggestions";
import { openDemo } from "../b180t/draft";
import { words } from "../b180t/words";
import { test } from "../consoleErrors";
import { expectInPlace, sizes, toEnd, topOf } from "./place";

for (const size of sizes) {
  for (const locale of locales) {
    test(`${locale} ${size.width}: K1 the story stays when a suggestion goes away`, async ({ page }) => {
      await page.setViewportSize(size);
      const { field } = await openDemo(page, locale);
      const [warm, standard] = stories(locale);
      const { texts } = panelOf(page, locale);
      await field("story").fill(words[locale].story);
      await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
      const before = await topOf(field("story"));
      await field("story").fill(standard);
      await expect(texts).toHaveText([warm]);
      await expectInPlace(field("story"), before);
    });
  }
}

test("K1 the story stays at the page end when a suggestion goes away and the page gets shorter", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 });
  const { field } = await openDemo(page, "en");
  const [warm, standard] = stories("en");
  const { texts } = panelOf(page, "en");
  // The shelter made the last field higher, so the form is longer than the preview.
  await field("need").evaluate((element) => (element.style.height = "500px"));
  await field("story").fill(words.en.story);
  await expect(texts).toHaveText([warm, standard], { timeout: 5000 });
  await toEnd(page);
  await expect(field("story")).toBeInViewport({ ratio: 1 });
  const before = await topOf(field("story"));
  await field("story").fill(standard);
  await expect(texts).toHaveText([warm]);
  await expectInPlace(field("story"), before);
});
