import { expect, type Locator } from "@playwright/test";

import type { Loc } from "../b19/login";
import type { Member } from "../b194/setup";
import { expectSeen } from "../b158t/seen";
import type { Campaign } from "./malay";

export const views = (["en", "ms"] as const).flatMap((locale) => [1280, 390].map((width) => ({ locale, width })));
export const milo = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

/** The names on the pages of a language: the original text in the other language, and the names in the page language. */
export function namesOn(page: Loc, member: Member, malay: Campaign) {
  const { campaign, translated } = member;
  const translatedName = page === "ms" ? translated.title : `Help ${translated.animal.name}: Eye surgery`;
  return page === "ms"
    ? { other: campaign.title, lang: "en", own: malay.title, translated: translatedName }
    : { other: malay.title, lang: "ms", own: campaign.title, translated: translatedName };
}

/** The user sees the name one time, and the element of the name has this lang itself. */
export async function expectLang(names: Locator, name: string, lang: string) {
  const element = names.and(names.page().getByText(name, { exact: true }));
  await expect(element).toHaveCount(1);
  await expectSeen(element);
  await expect(element).toHaveAttribute("lang", lang);
}

/** The user sees the name one time. It has no lang, and its language is the language of the page. */
export async function expectNoLang(names: Locator, name: string, page: Loc) {
  const element = names.and(names.page().getByText(name, { exact: true }));
  await expect(element).toHaveCount(1);
  await expectSeen(element);
  await expect(element).not.toHaveAttribute("lang");
  expect(await element.evaluate((el) => el.closest("[lang]") === document.documentElement)).toBe(true);
  await expect(names.page().locator("html")).toHaveAttribute("lang", page);
}
