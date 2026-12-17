import { expect, type Page } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

/** The tester's proof of B-44: an unknown campaign gets a 404 page with lang and text from the server. */

export const messages = { en, ms } as const;
export type Locale = keyof typeof messages;
export const locales = ["en", "ms"] as const;
export const otherLocale = { en: "ms", ms: "en" } as const;
export const routes = [
  { name: "K1", suffix: "" },
  { name: "K2", suffix: "/donate" },
] as const;

/** The checks of the raw server HTML, without a browser and without redirects. */
export async function expectServerNotFound(page: Page, path: string, locale: Locale) {
  const response = await page.request.get(path, { maxRedirects: 0 });
  const html = await response.text();
  const t = messages[locale];
  expect(response.status(), path.slice(0, 80)).toBe(404);
  expect(html).not.toContain("__next_error__");
  expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
  expect(html).toContain(`<h1>${t.Campaign.notFoundTitle}</h1>`);
  expect(html).toContain(`<title>${t.Campaign.notFoundTitle} – ${t.Metadata.title}</title>`);
}
