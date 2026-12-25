import { expect, type Page } from "@playwright/test";

import { type Loc } from "../b75/shelter";
import { openMember } from "./controls";
import { writeAbout, writeCard } from "./member";
import { cases, personName, type Card } from "./texts";
import { cardOf } from "./visitor";

/** The good texts in one language. The names are the names that the member writes, on each page. */
export function goodTexts(source: Loc, locale: Loc): { about: string; cards: Card[] } {
  const { about, card, role } = cases.good;
  const cards = [{ name: personName[source], ...card[locale] }, { name: "Sofea Lim", ...role[locale] }];
  return { about: about[locale].about, cards };
}

/** The member writes the about text, a card with a text and a card with only a role. */
export async function writeGood(page: Page, shelter: string, source: Loc) {
  const { about, cards } = goodTexts(source, source);
  await openMember(page, source, shelter);
  await writeAbout(page, source, about);
  for (const card of cards) await writeCard(page, source, card);
}

/** The visitor opens the page in the other language until each translation of the worker shows. */
export async function openTranslated(visitor: Page, shelter: string, source: Loc, other: Loc) {
  const { about, cards } = goodTexts(source, other);
  await expect(async () => {
    await visitor.goto(`/${other}/shelter/${shelter}`);
    await expect(visitor.locator(".shelter-about")).toHaveText(about, { timeout: 1000 });
    for (const { name, role } of cards)
      await expect(cardOf(visitor, name).locator(".team-role")).toHaveText(role, { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
}
