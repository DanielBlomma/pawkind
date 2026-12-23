import { expect, type Page } from "@playwright/test";

import type { Loc } from "../b19/login";
import { discoverCard } from "../b66/public";

/** The language of an element: the lang of the element itself or of its closest parent with a lang. */
const langOf = (element: Element) => element.closest("[lang]")?.getAttribute("lang");

/**
 * WCAG 3.1.2: on Discover in the other language, the name and the purpose of a campaign that has only the original
 * text carry the language of that text, as on the campaign page (B-66).
 */
export async function expectCardLang(page: Page, shown: Loc, id: string, original: Loc) {
  const card = await discoverCard(page, shown, id);
  await expect.poll(() => card.locator(".card-title a").evaluate(langOf)).toBe(original);
  await expect.poll(() => card.locator(".card-summary").evaluate(langOf)).toBe(original);
}
