import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** The ids of the critical and serious axe issues of the WCAG 2.2 A and AA rules. */
export async function seriousAxeIssues(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map((violation) => violation.id);
}

/** The pictures of the proof go to BEVIS_DIR at 1280 and 390 CSS px, only when it is set. */
export async function takePictures(page: Page, name: string, fullPage = true) {
  if (!process.env.BEVIS_DIR) return;
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png`, fullPage });
  }
}
