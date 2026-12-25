import { expect } from "@playwright/test";

import { expectSeen } from "../b158t/seen";
import { test } from "../consoleErrors";
import { locales } from "../pages";

// B-182 (Daniel, #3527): on Discover, the shelter map comes directly before the Milo story, and the chapter numbers
// are in sequence from the top.
const labels = {
  en: ["Chapter 01 — On location", "Chapter 02 — Now showing", "Chapter 03 — Discover", "Chapter 04 — How it works"],
  ms: ["Bab 01 — Di lokasi", "Bab 02 — Sedang ditayangkan", "Bab 03 — Teroka", "Bab 04 — Cara ia berfungsi"],
};

/** In the browser: each element starts below the element before it. */
function fromTheTop(list: Element[]) {
  const top = (element: Element) => element.getBoundingClientRect().top;
  return list.every((element, i) => i === 0 || top(element) > top(list[i - 1]));
}

for (const locale of locales) {
  for (const width of [1440, 390]) {
    test.describe(`/${locale} at ${width}`, () => {
      test.use({ viewport: { width, height: 900 } });

      test("the map comes directly before the story, and the chapters are in sequence", async ({ page }) => {
        await page.goto(`/${locale}`);
        await expect(page.locator("#map + #story + #campaigns + #how")).toHaveCount(1);
        const chapters = page.locator(".map-chapter, .story-chapter, .list-chapter, .how-chapter");
        await expect(chapters).toHaveText(labels[locale]);
        await expectSeen(chapters);
        expect(await chapters.evaluateAll(fromTheTop), "the labels go down the page").toBe(true);
      });
    });
  }
}
