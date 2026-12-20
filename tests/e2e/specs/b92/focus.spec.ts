import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

// B-92 T2: the focus outline (2 px offset + 3 px width) of each header link is fully in the header and the window,
// also on the top row at 390 (SCREEN found a cut top edge of PawKind).
const ring = 5;

for (const width of [1280, 390, 320]) {
  for (const locale of ["en", "ms"]) {
    test(`/${locale} at ${width} CSS px: each header focus outline is fully visible`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      const outside = await page.evaluate((ring) => {
        const header = document.querySelector("header")!.getBoundingClientRect();
        return [...document.querySelectorAll("header a")].flatMap((link) => {
          const box = link.getBoundingClientRect();
          const inside = box.top - ring >= 0 && box.bottom + ring <= header.bottom && box.left - ring >= 0;
          return inside && box.right + ring <= window.innerWidth ? [] : [link.textContent];
        });
      }, ring);
      expect(outside).toEqual([]);
    });
  }
}
