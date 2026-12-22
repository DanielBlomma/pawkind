import { expect, type Page } from "@playwright/test";

import { localeStrings, messages, otherLocale, type Locale } from "./messages";
import { textsWithLang } from "./texts";

/** The title of the group of tests: each text is in the language of the html lang. */
export function langTitle(javaScriptEnabled: boolean) {
  return `each text is in the language of the html lang (JavaScript ${javaScriptEnabled ? "on" : "off"})`;
}

/** The page has a valid html lang, and each text is in the language of its lang. */
export async function expectPageInLocale(page: Page, locale: Locale) {
  const lang = await page.locator("html").getAttribute("lang");
  expect(lang).toBe(locale);
  expect(Intl.getCanonicalLocales(lang ?? "")).toEqual([locale]);

  const texts = await textsWithLang(page);
  expect(texts.length).toBeGreaterThan(10);
  expect(texts.filter(({ text, lang }) => !localeStrings[lang]?.has(text))).toEqual([]);
  // The only texts in the other language are the code and the name of that language: "BM Bahasa Melayu" in the
  // header link and "Bahasa Melayu" in the footer link, each with its own lang.
  const other = otherLocale[locale];
  expect(texts.filter((entry) => entry.lang !== locale)).toEqual([
    { text: messages[other].LanguagesShort[other], lang: other },
    { text: messages[other].Languages[other], lang: other },
    { text: messages[other].Languages[other], lang: other },
  ]);

  const { NotFound, Metadata } = messages[locale];
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(NotFound.title);
  await expect(page.getByRole("main")).toContainText(NotFound.text);
  const link = page.getByRole("main").getByRole("link", { name: NotFound.link });
  await expect(link).toHaveAttribute("href", `/${locale}`);
  await expect(page).toHaveTitle(`${NotFound.title} – ${Metadata.title}`);
}
