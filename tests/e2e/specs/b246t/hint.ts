import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { type Loc, words } from "./words";

/** The group of the campaigns. Its name is the legend. */
export const group = (page: Page, locale: Loc) => page.getByRole("group", { name: words[locale].legend });

export async function openForm(page: Page, locale: Loc, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`/${locale}/sponsors`);
  await expect(page.getByRole("button", { name: words[locale].next })).toBeEnabled(); // Enabled after hydration.
}

/** Runs in the page: the lines of the text with an end that is outside the window, cut or covered. */
function cutLines(element: Element) {
  const text = document.createRange();
  text.selectNodeContents(element);
  const ends = [...text.getClientRects()].flatMap(({ left, right, top, height }) => [
    document.elementFromPoint(left + 1, top + height / 2),
    document.elementFromPoint(right - 1, top + height / 2),
  ]);
  return { lines: ends.length / 2, cut: ends.filter((end) => end !== element).length };
}

/** The user can read the full hint, the old hint is not on the page, and the page has no side scroll. */
export async function expectFullHint(page: Page, locale: Loc) {
  const hint = group(page, locale).locator(".pk-hint");
  await expect(hint).toHaveText(words[locale].hint);
  await expectSeen(hint);
  await expect(page.getByText(words[locale].old)).toHaveCount(0);
  await hint.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const { lines, cut } = await hint.evaluate(cutLines);
  expect(lines).toBeGreaterThan(0);
  expect(cut, "the ends of the lines that the user cannot read").toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
}
