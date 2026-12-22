import type { Page } from "@playwright/test";

/** A proof picture in the folder of the BEVIS environment variable. Without BEVIS, nothing. */
export async function shot(page: Page, name: string) {
  if (process.env.BEVIS) await page.screenshot({ path: `${process.env.BEVIS}/${name}.png` });
}

/** The two proof pictures at 1280 and 390 CSS px: NAME-1280.png and NAME-390.png. */
export async function shots(page: Page, name: string) {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await shot(page, `${name}-${width}`);
  }
}
