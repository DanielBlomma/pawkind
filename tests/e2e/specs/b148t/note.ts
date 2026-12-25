import { expect, type Locator } from "@playwright/test";

import { expectSeen } from "../b158t/seen";
import type { Loc } from "../b75/shelter";
import { words } from "./words";

/** What a visitor reads: the text in the page language, a translation from source, or the original in source. */
export type Seen = { kind: "own" | "translated" | "original"; source: Loc; page: Loc };

/** The text is seen, and its language for a screen reader is the language of the words. */
export async function expectText(element: Locator, text: string, lang: Loc) {
  await expect(element).toHaveText(text);
  await expectSeen(element);
  expect(await element.evaluate((el) => el.closest("[lang]")?.getAttribute("lang")), text).toBe(lang);
}

/** The note after the text: the approved words, and a seen link to the original only for a translation. */
export async function expectNote(note: Locator, { kind, source, page }: Seen, href: string) {
  if (kind === "own") return expect(note).toHaveCount(0);
  const { translated, link: label, originalOnly } = words[page];
  const link = note.locator("a[href], [role=link]");
  await expectText(note, kind === "translated" ? `${translated} ${label}` : originalOnly, page);
  if (kind === "original") return expect(link).toHaveCount(0);
  await expect(link).toHaveCount(1);
  await expectSeen(link);
  await expect(note.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", href);
  await expect(link).toHaveAttribute("hreflang", source);
}
