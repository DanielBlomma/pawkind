import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { mapParts, seed } from "./map";

type Box = { left: number; right: number; top: number; bottom: number; width: number; height: number };
const apart = (a: Box, b: Box) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;

// B-75 criterion 1 with a pointer: a click on the centre of each seed dot selects its shelter, and each dot has its
// own 44 x 44 px area, also where Selangor and Kuala Lumpur are close (320 and 390 CSS px).
for (const width of [320, 390, 1280]) {
  test(`at ${width} CSS px a click on each dot and each row selects the same shelter`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/en", { waitUntil: "networkidle" });
    const { dots, row, card } = mapParts(page);
    await expect(dots).toHaveCount(4);
    for (const [i, shelter] of seed.entries()) {
      const point = dots.nth(i).locator(".map-point");
      await point.scrollIntoViewIfNeeded();
      const box = (await point.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(row(shelter.id)).toHaveAttribute("aria-pressed", "true");
      await expect(dots.nth(i)).toHaveAttribute("aria-label", `${shelter.name}, ${shelter.place}`);
      await expect(card).toHaveText(shelter.name);
    }
    const boxes: Box[] = await dots.evaluateAll((list) => list.map((dot) => dot.getBoundingClientRect().toJSON()));
    for (const [i, a] of boxes.entries()) {
      expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(44);
      for (const b of boxes.slice(i + 1)) expect(apart(a, b)).toBe(true);
    }
    for (const [i, shelter] of seed.entries()) {
      await row(shelter.id).click();
      await expect(dots.nth(i)).toHaveAttribute("aria-pressed", "true");
    }
  });
}
