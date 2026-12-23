import type { Page } from "@playwright/test";

/** A proof picture of the viewport in BEVIS_DIR (as proofSteps.ts). Without BEVIS_DIR, nothing. */
export async function shot(page: Page, name: string) {
  if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}
