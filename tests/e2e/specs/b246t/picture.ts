import type { Page } from "@playwright/test";

import { group } from "./hint";
import type { Loc } from "./words";

/** A picture from the legend of the campaigns down, in BEVIS_DIR, only when it is set. */
export async function picture(page: Page, name: string, locale: Loc) {
  if (!process.env.BEVIS_DIR) return;
  await page.waitForLoadState("networkidle");
  await group(page, locale).evaluate((element) => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 80));
  await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}
