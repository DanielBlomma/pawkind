import { expect, test } from "@playwright/test";

import { seeAllCards } from "./seeAll";

// B-42: the image box shows the full demo drawing. The drawings have the viewBox 0 0 160 90.
const drawingRatio = 160 / 90;
const widths = [320, 390, 1280];
const views = [
  { path: "/en", image: ".browse-card .browse-image", count: 8 },
  { path: "/en/campaigns/milo-vaccines", image: ".campaign-image", count: 1 },
];

for (const width of widths) {
  for (const view of views) {
    test(`${view.path} shows each full demo drawing with a Demo label at ${width} CSS px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(view.path);
      await seeAllCards(page);
      const images = page.locator(view.image);
      await expect(images).toHaveCount(view.count);

      for (const image of await images.all()) {
        // The browse images load lazily, so each image must come into view first.
        await image.scrollIntoViewIfNeeded();
        await expect(image).toHaveJSProperty("complete", true);
        const result = await image.evaluate((element: HTMLImageElement) => {
          const box = element.getBoundingClientRect();
          // An ancestor that hides its overflow must hold the full image box.
          const clipped = [];
          for (let parent = element.parentElement; parent; parent = parent.parentElement) {
            if (getComputedStyle(parent).overflow === "visible") continue;
            const area = parent.getBoundingClientRect();
            const inside =
              box.left >= area.left - 0.5 &&
              box.top >= area.top - 0.5 &&
              box.right <= area.right + 0.5 &&
              box.bottom <= area.bottom + 0.5;
            if (!inside) clipped.push(parent.tagName);
          }
          return {
            loaded: element.naturalWidth > 0,
            ratio: box.width / box.height,
            fit: getComputedStyle(element).objectFit,
            insidePage: box.left >= -0.5 && box.right <= document.documentElement.clientWidth + 0.5,
            clipped,
          };
        });
        expect(result.loaded).toBe(true);
        // The box has the ratio of the viewBox and fills it without a crop, so no part of the drawing is cut.
        expect(Math.abs(result.ratio / drawingRatio - 1)).toBeLessThan(0.01);
        expect(result.fit).toBe("fill");
        expect(result.insidePage).toBe(true);
        expect(result.clipped).toEqual([]);
      }

      // Memory #2127: each mock image has a Demo label.
      if (view.count > 1) {
        for (const card of await page.locator(".browse-card").all()) {
          await expect(card.locator(".demo-label")).toBeVisible();
        }
      } else {
        await expect(page.locator("main .demo-label")).toBeVisible();
      }
    });
  }
}
