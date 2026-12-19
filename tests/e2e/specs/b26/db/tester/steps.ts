import { expect, type Locator, type Page } from "@playwright/test";

import { pageLayout } from "../../../b15t-k5-layout";
import { historyLines } from "../../moderator";
import { axeInEachTheme } from "../../../b62/axe";

/** Pushes Tab until the element has the focus, as a keyboard user does (at most 80 times). */
export async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 80 && !(await target.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(target).toBeFocused();
}

/** Axe in each theme, then no side scroll and 44x44 CSS px controls at 320 CSS px. */
export async function checked(page: Page) {
  await axeInEachTheme(page);
  await page.setViewportSize({ width: 320, height: 800 });
  const layout = await page.evaluate(pageLayout, "button, textarea, .pk-button, .draft-link");
  expect(layout).toEqual({ scroll: 0, outside: [], small: [], broken: [] });
  await page.setViewportSize({ width: 1280, height: 720 });
}

/** The lines of the audit history page (en) of a shelter or a campaign, without the date. */
export async function historyOf(page: Page, kind: "shelter" | "campaign", id: string) {
  await page.goto(`/en/moderation/${kind}s/${id}`);
  return (await historyLines(page)).map((dd) => dd.slice(1));
}
