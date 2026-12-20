import { expect, type Page } from "@playwright/test";

/** The API fields of the hero and of Chapter 01 (docs/design/artifact/README.md). */
export const topFields = '[data-pk-mask^="hero-"], [data-pk-mask="featured-amount"]';

/** The bottom of Chapter 01 (#story) in page pixels. */
function storyEnd(page: Page) {
  return page.locator("#story").evaluate((story) => Math.ceil(story.getBoundingClientRect().bottom + window.scrollY));
}

/**
 * B-96: the page from the top to the end of Chapter 01 against the top reference picture. The same rules as the
 * B-92 picture test: the API fields are masked, any colour change counts (threshold 0), at most 2 % of the pixels.
 */
export async function topMatchesReference(page: Page, width: number) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`discover-top-${width}.png`, {
    fullPage: true,
    clip: { x: 0, y: 0, width, height: await storyEnd(page) },
    animations: "disabled",
    caret: "hide",
    mask: [page.locator(topFields)],
    threshold: 0,
    maxDiffPixelRatio: 0.02,
  });
}
