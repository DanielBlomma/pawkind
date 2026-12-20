import type { Page } from "@playwright/test";

/** A picture of the viewport for the proof, only when BEVIS_DIR is set. */
export async function picture(page: Page, name: string) {
  if (!process.env.BEVIS_DIR) return;
  await page.waitForFunction(() =>
    [...document.images].every((image) => image.complete || image.getBoundingClientRect().top > innerHeight || image.getBoundingClientRect().bottom < 0),
  );
  await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}
