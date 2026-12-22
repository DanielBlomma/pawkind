import { expect, type Locator, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";

/**
 * A picture of the viewport in BEVIS_DIR, when it is set, with the target in view. The name is the criterion, the
 * step, "ms" for Bahasa Melayu and the width: k2-1280, k2-draft-ms-390.
 */
export async function shot(page: Page, target: Locator, criterion: string, locale: Loc, step = "") {
  // A card can render again after the hydration: try again.
  await expect(async () => target.scrollIntoViewIfNeeded({ timeout: 1000 })).toPass();
  const name = [criterion, step, locale === "ms" ? "ms" : "", page.viewportSize()?.width].filter(Boolean).join("-");
  if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}
