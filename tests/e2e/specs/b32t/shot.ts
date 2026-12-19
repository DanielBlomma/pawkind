import type { Page } from "@playwright/test";

const picture = (name: string) => new URL(`../../../../.orkestern/bevis/${name}.png`, import.meta.url).pathname;

/** The proof pictures of the page at 1280 and 390 CSS px (name-1280.png, name-390.png). Git does not keep them. */
export async function shoot(page: Page, name: string) {
  const size = page.viewportSize() ?? { width: 1280, height: 720 };
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: picture(`${name}-${width}`), fullPage: true });
  }
  await page.setViewportSize(size);
}
