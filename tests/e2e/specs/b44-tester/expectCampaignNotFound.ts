import { expect, type Page } from "@playwright/test";

import { type Locale, messages, otherLocale } from "./steps";
import { textsWithLang } from "./textsWithLang";

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}
const localeStrings: Record<string, Set<string>> = { en: new Set(strings(messages.en)), ms: new Set(strings(messages.ms)) };

/** The page that the user sees: lang, title, h1, text and link of the locale, and no text of the other language. */
export async function expectCampaignNotFound(page: Page, locale: Locale) {
  const t = messages[locale];
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page).toHaveTitle(`${t.Campaign.notFoundTitle} – ${t.Metadata.title}`);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.notFoundTitle);
  await expect(main.getByText(t.Campaign.notFoundText, { exact: true })).toBeVisible();
  await expect(main.getByRole("link", { name: t.Campaign.notFoundLink })).toHaveAttribute("href", `/${locale}`);

  const texts = await textsWithLang(page);
  expect(texts.length).toBeGreaterThan(10);
  expect(texts.filter(({ text, lang }) => !localeStrings[lang]?.has(text))).toEqual([]);
  const other = otherLocale[locale];
  // The only texts in the other language: "BM Bahasa Melayu" in the header link and the name in the footer link.
  expect(texts.filter((entry) => entry.lang !== locale)).toEqual([
    { text: messages[other].LanguagesShort[other], lang: other },
    { text: messages[other].Languages[other], lang: other },
    { text: messages[other].Languages[other], lang: other },
  ]);
}
