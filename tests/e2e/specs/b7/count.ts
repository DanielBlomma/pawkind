import type { Page } from "@playwright/test";

import { type Locale, messages } from "../campaignText";

/** The count of the live region. With a type of help (not All), the text also names it (B-96). */
export function countText(locale: Locale, count: number, cause = "") {
  const found =
    locale === "en"
      ? count === 0 ? "No campaigns found" : count === 1 ? "1 campaign found" : `${count} campaigns found`
      : count === 0 ? "Tiada kempen dijumpai" : `${count} kempen dijumpai`;
  return cause ? `${found} ${locale === "en" ? "for" : "untuk"} ${messages(locale).Causes[cause]}` : found;
}

/** The type of help of the pressed chip, or "" for All. */
export async function pressedCause(page: Page, locale: Locale) {
  const text = messages(locale);
  const label = await page.getByRole("group", { name: text.Browse.causeLabel }).locator("[aria-pressed=true]").innerText();
  const cause = Object.entries(text.Causes as Record<string, string>).find(([, name]) => label.endsWith(name));
  return cause?.[0] ?? "";
}
