import type { Locator, Page } from "@playwright/test";

const sizes = [
  [1280, 800],
  [390, 844],
];

/**
 * The proof pictures NAME-1280.png and NAME-390.png, only when BEVIS_DIR is set: the page from the top of the first
 * element to the bottom of the last one (all of them, also when they are taller than the window). The width stays 390.
 */
export async function shot(page: Page, name: string, ...parts: Locator[]) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const boxes = await Promise.all(parts.map(async (part) => (await part.boundingBox())!));
    const scroll = await page.evaluate(() => window.scrollY);
    const top = Math.min(...boxes.map((box) => box.y)) + scroll - 8;
    const bottom = Math.max(...boxes.map((box) => box.y + box.height)) + scroll + 8;
    await page.screenshot({ path: `${dir}/${name}-${width}.png`, fullPage: true, clip: { x: 0, y: top, width, height: bottom - top } });
  }
}
