import type { Page } from "@playwright/test";

const twoFrames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

/** Full-page pictures at 1280 and 390 CSS px in BEVIS_DIR, only when it is set. */
export async function pictures(page: Page, name: string) {
  const dir = process.env.BEVIS_DIR;
  for (const width of dir ? [1280, 390] : []) {
    await page.setViewportSize({ width, height: 900 });
    // After a viewport change, a full-page picture can omit content without a scroll to the top and two frames.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(twoFrames);
    await page.screenshot({ path: `${dir}/${name}-${width}.png`, fullPage: true });
  }
}
