import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";

/** The name in a row, and the value of its lang attribute (null: the element has no lang attribute). */
export type Row = [name: string, lang: "en" | "ms" | null];
type List = "animals" | "donations";

export const views = (["en", "ms"] as const).flatMap((locale) => [1280, 390].map((width) => ({ locale, width })));
export const section = (page: Page, list: List) => page.locator(`section[aria-labelledby="donor-${list}"]`);

/**
 * The user sees exactly these names in the list, in this sequence. The link of each name has this lang attribute.
 * A name with null also gets the language of the page: no parent below html has a lang.
 */
export async function expectNames(page: Page, locale: Loc, list: List, rows: Row[]) {
  const links = section(page, list).getByRole("link");
  await expect(links).toHaveText(rows.map(([name]) => name));
  await expectSeen(links);
  expect(await links.evaluateAll((all) => all.map((link) => [link.textContent, link.getAttribute("lang")]))).toEqual(rows);
  const spoken = await links.evaluateAll((all) => all.map((link) => link.closest("[lang]")?.getAttribute("lang")));
  expect(spoken).toEqual(rows.map(([, lang]) => lang ?? locale));
  const plain = links.and(page.locator(":not([lang])"));
  expect(await plain.evaluateAll((all) => all.every((link) => link.closest("[lang]") === document.documentElement))).toBe(true);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

/** The only elements with a lang attribute in main are these texts. */
export const expectOnlyLangs = (page: Page, texts: string[]) => expect(page.locator("main [lang]")).toHaveText(texts);

/** The page has no horizontal scroll. */
export async function expectFits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}
