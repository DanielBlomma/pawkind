import { expect, type Page } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

/** The tester's proof of B-45: the language links on a 404 path with a dot change only the locale segment. */

export const messages = { en, ms } as const;
export const locales = ["en", "ms"] as const;
const otherLocale = { en: "ms", ms: "en" } as const;

export function languageLink(page: Page, locale: "en" | "ms") {
  return page.getByRole("banner").getByRole("link", { name: messages[locale].Languages[locale], exact: true });
}

/** The 404 page in the locale: lang, title, h1, text, and no text of the other locale. */
export async function expect404PageIn(page: Page, locale: "en" | "ms") {
  const t = messages[locale];
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page).toHaveTitle(`${t.NotFound.title} – ${t.Metadata.title}`);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.NotFound.title);
  await expect(main).toContainText(t.NotFound.text);
  await expect(main).not.toContainText(messages[otherLocale[locale]].NotFound.title);
  await expect(main).not.toContainText(messages[otherLocale[locale]].NotFound.text);
  await expect(languageLink(page, locale)).toHaveAttribute("aria-current", "page");
}

/** Click the language link and expect the 404 page of the same path in the new locale. */
export async function changeLanguage(page: Page, to: "en" | "ms", rest: string) {
  const path = `/${to}/${rest}`;
  const response = page.waitForResponse(
    (answer) => answer.request().resourceType() === "document" && new URL(answer.url()).pathname === path,
  );
  await languageLink(page, to).click();
  expect((await response).status(), path).toBe(404);
  await expect(page).toHaveURL(path);
  await expect404PageIn(page, to);
}
