import type { Locator, Page } from "@playwright/test";

import type { Loc } from "../b19/login";

/** A picture of the screen with the card of this checkbox in the middle, in BEVIS_DIR, only when it is set. */
export async function cardPicture(page: Page, name: string, locale: Loc, checkbox: Locator) {
  const dir = process.env.BEVIS_DIR;
  if (!dir) return;
  await checkbox.evaluate((element) => element.closest("li")?.scrollIntoView({ block: "center", behavior: "instant" }));
  const file = [name, ...(locale === "ms" ? ["ms"] : []), page.viewportSize()?.width].join("-");
  await page.screenshot({ path: `${dir}/${file}.png` });
}
