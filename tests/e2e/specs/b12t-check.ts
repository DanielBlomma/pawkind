import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

import { proof } from "./b12t-proof";

/**
 * The checks of B-12 K5 on the page as it is now: each text and control of main is visible, no horizontal scroll,
 * each element of main inside the viewport and not cut, each control 44×44 CSS px or more (#2249), and no critical or serious axe issue.
 */
export async function checkPage(page: Page, width: number) {
  const shown = page.locator("main :is(h1, h2, h3, legend, label, .pk-hint, .pk-error, button, a, input, textarea, img, p, dt, dd)");
  for (const element of await shown.all()) await expect(element).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const faults = await page.evaluate((w) => {
    const found: string[] = [];
    for (const element of document.querySelectorAll("main *")) {
      const box = element.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      const name = element.outerHTML.slice(0, 70);
      if (box.left < -0.5 || box.right > w + 0.5) found.push(`outside: ${name}`);
      // The text for screen readers only is cut on purpose (B-179).
      const hidden = element.matches(".pk-visually-hidden");
      const cut = !hidden && getComputedStyle(element).overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1;
      if (cut) found.push(`cut: ${name}`);
      const control = element.matches("a, button, input:not([type=radio]), textarea, .pk-choice");
      if (control && (box.width < 44 || box.height < 44)) found.push(`small: ${name}`);
    }
    return found;
  }, width);
  expect(faults).toEqual([]);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
}

/** checkPage at 320 CSS px, then pictures of the state at 320, 1280 and 390 CSS px. */
export async function at320(page: Page, name: string) {
  await checkPage(page, 320);
  await proof(page, name, [320, 1280, 390]);
}
