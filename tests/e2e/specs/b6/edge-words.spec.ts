import { expect } from "@playwright/test";

import { pages } from "./data";
import { test } from "./fixture";
import { attributes } from "./page";
import { tooWideWords } from "./words";

test.describe("K1 edge cases", () => {
  test("larger text keeps each heading word on one line at each phone width from 320 to 480 CSS px", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("pawkind-text-size", "large"));
    const broken: string[] = [];
    for (const locale of ["en", "ms"]) {
      for (const path of pages) {
        await page.setViewportSize({ width: 480, height: 800 });
        await page.goto(`/${locale}${path}`);
        expect((await attributes(page)).textSize).toBe("large");
        for (let width = 320; width <= 480; width += 5) {
          await page.setViewportSize({ width, height: 800 });
          // overflow-wrap breaks a long word without a hyphen. Each word must fit on one line of its heading.
          const words = await page.locator("h1, h2").evaluateAll(tooWideWords);
          for (const word of words) broken.push(`/${locale}${path} at ${width} CSS px: ${word}`);
        }
      }
    }
    expect(broken).toEqual([]);
  });
});
