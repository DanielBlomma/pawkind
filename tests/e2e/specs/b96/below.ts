import { expect, type Page } from "@playwright/test";

const masks = "[data-pk-mask]";

/** The part of the page below the header, in page pixels. */
function belowHeader(page: Page) {
  return page.evaluate(() => {
    const top = Math.ceil(document.querySelector("header")!.getBoundingClientRect().bottom + window.scrollY);
    return { top, height: document.documentElement.scrollHeight - top };
  });
}

/**
 * B-96: all of Discover below the header against the reference picture of the artifact. The API fields are masked,
 * any colour change counts (threshold 0), and at most 2 % of the pixels can be different.
 */
export async function belowMatchesReference(page: Page, width: number) {
  await page.evaluate(() => document.fonts.ready);
  const { top, height } = await belowHeader(page);
  await expect(page).toHaveScreenshot(`discover-${width}.png`, {
    fullPage: true,
    clip: { x: 0, y: top, width, height },
    animations: "disabled",
    caret: "hide",
    mask: [page.locator(masks)],
    threshold: 0,
    maxDiffPixelRatio: 0.02,
  });
}
