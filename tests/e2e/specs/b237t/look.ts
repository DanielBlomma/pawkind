import { expect, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import type { Loc } from "../b19/login";

export const views = ([1280, 390] as const).flatMap((width) => (["en", "ms"] as const).map((locale) => ({ width, locale })));
const text = { en: "Needs extra help", ms: "Perlu bantuan tambahan" };

/** The card or the page shows the label "Needs extra help" in the language of the page, or it does not have the label. */
export async function expectLabel(part: Locator, locale: Loc, shown: boolean, about: string) {
  const label = part.locator(".campaign-label").getByText(text[locale], { exact: true });
  await expect(label, about).toHaveCount(shown ? 1 : 0);
  if (shown) await expectSeen(label);
}

/** No horizontal scroll at the width of the page. */
export const expectNoScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

/** A picture of the page from the top element, in BEVIS_DIR, only when it is set. height: more cards in one picture. */
export async function picture(page: Page, name: string, top: Locator, height = 900) {
  if (!process.env.BEVIS_DIR) return;
  await page.setViewportSize({ width: page.viewportSize()!.width, height });
  await top.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}
