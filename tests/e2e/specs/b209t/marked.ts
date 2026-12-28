import { expect, type Locator, type Page } from "@playwright/test";

import { expectSeen } from "../b158t/seen";
import type { Loc } from "../b19/login";
import type { Campaign } from "./campaigns";

/** The texts that must have a lang: the heading and the button name of each recommendation, then the full list. */
export const markedTexts = (lang: Loc, page: Loc, recommended: Campaign[], full: Campaign[]) => [
  ...recommended.flatMap(({ text }) => [[lang, text[page].name], [lang, text[page].name]]),
  ...full.flatMap(({ text }) => [[lang, text[page].name], [lang, text[page].purpose]]),
];

/** The lang and the text of each element. */
const langs = (all: Element[]) => all.map((element) => [element.getAttribute("lang"), element.textContent]);

/**
 * All elements of main with a lang are exactly these. main and the elements around it have only the lang of html, so
 * all other words have the page language.
 */
export async function expectMarked(page: Page, locale: Loc, marked: string[][]) {
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  const main = page.getByRole("main");
  expect(await main.evaluate((element) => element.closest("[lang]")?.tagName)).toBe("HTML");
  await expect.poll(() => main.locator("[lang]").evaluateAll(langs)).toEqual(marked);
}

/** The card shows the title, and the card has only the lang of html. */
export async function expectNoLang(card: Locator, title: string) {
  await expect(card).toHaveCount(1);
  await expectSeen(card.getByText(title, { exact: true }).first());
  await expect(card.locator("[lang]")).toHaveCount(0);
  expect(await card.evaluate((element) => element.closest("[lang]")?.tagName)).toBe("HTML");
}
