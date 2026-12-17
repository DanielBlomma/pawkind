import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * The checks of B-12 K5 on the page as it is now: no horizontal scroll, each element of main inside the viewport and
 * not cut, each control 44×44 CSS px or more (#2249), and no critical or serious axe issue.
 */
export async function checkPage(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const faults = await page.evaluate((w) => {
    const found: string[] = [];
    for (const element of document.querySelectorAll("main *")) {
      const box = element.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      const name = element.outerHTML.slice(0, 70);
      if (box.left < -0.5 || box.right > w + 0.5) found.push(`outside: ${name}`);
      const cut = getComputedStyle(element).overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1;
      if (cut) found.push(`cut: ${name}`);
      const control = element.matches("a, button, input:not([type=radio]), .pk-choice");
      if (control && (box.width < 44 || box.height < 44)) found.push(`small: ${name}`);
    }
    return found;
  }, width);
  expect(faults).toEqual([]);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => v.impact === "critical" || v.impact === "serious")).toEqual([]);
}
