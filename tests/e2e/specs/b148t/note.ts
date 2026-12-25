import { expect, type Locator } from "@playwright/test";

import { expectSeen } from "../b158t/seen";
import { fill, texts, type Loc } from "../b75/shelter";

/** What a visitor reads: the text in the page language, a translation from source, or the original in source. */
export type Seen = { kind: "own" | "translated" | "original"; source: Loc; page: Loc };

/** The text is seen, and its language for a screen reader is the language of the words. */
export async function expectText(element: Locator, text: string, lang: Loc) {
  await expect(element).toHaveText(text);
  await expectSeen(element);
  expect(await element.evaluate((el) => el.closest("[lang]")?.getAttribute("lang")), text).toBe(lang);
}

/** The note after the text: exact words, and a link to the original only for a translation. */
export async function expectNote(note: Locator, { kind, source, page }: Seen, href: string) {
  if (kind === "own") return expect(note).toHaveCount(0);
  const t = texts[page];
  const language = t.Languages[source];
  const link = note.getByRole("link");
  const words = kind === "translated" ? `${t.Campaign.translated} ${t.Campaign.showOriginal}` : t.Campaign.originalOnly;
  await expectText(note, fill(words, { language }), page);
  await expect(link).toHaveCount(kind === "translated" ? 1 : 0);
  if (kind === "original") return;
  await expect(link).toHaveAccessibleName(fill(t.Campaign.showOriginal, { language }));
  await expect(link).toHaveAttribute("href", href);
  await expect(link).toHaveAttribute("hreflang", source);
}
