import { expect, type Page } from "@playwright/test";

import { expectNote, expectText, type Seen } from "./note";
import type { Card } from "./texts";

export const cardOf = (page: Page, name: string) =>
  page.locator("#team .team-card").filter({ has: page.getByRole("heading", { level: 3, name, exact: true }) });

export async function expectAbout(page: Page, shelter: string, about: string, seen: Seen) {
  await expectText(page.locator(".shelter-about"), about, seen.kind === "original" ? seen.source : seen.page);
  const note = page.locator(seen.kind === "own" ? ".shelter-hero .campaign-translation" : ".shelter-about + .campaign-translation");
  await expectNote(note, seen, `/${seen.source}/shelter/${shelter}`);
}

export async function expectCard(page: Page, shelter: string, { name, role, text }: Card, seen: Seen) {
  const card = cardOf(page, name);
  const lang = seen.kind === "original" ? seen.source : seen.page;
  await expect(card.locator(".team-name")).toHaveText(name);
  await expectText(card.locator(".team-role"), role, lang);
  if (text) await expectText(card.locator(".team-text"), text, lang);
  else await expect(card.locator(".team-text")).toHaveCount(0);
  await expectNote(card.locator(".campaign-translation"), seen, `/${seen.source}/shelter/${shelter}#team`);
}

/** The about text and each card of the page. */
export async function expectPage(page: Page, shelter: string, about: string, cards: Card[], seen: Seen) {
  await expectAbout(page, shelter, about, seen);
  for (const card of cards) await expectCard(page, shelter, card, seen);
}
