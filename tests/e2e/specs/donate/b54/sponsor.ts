import { expect, type Page } from "@playwright/test";

import { texts, type Locale } from "./texts";

/** On /sponsors: a simulated sponsorship of RM 100 to Bella, then the sponsor dashboard. */
export async function sponsor100(page: Page, locale: Locale) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await main.getByRole("checkbox", { name: t.bella }).check();
  await main.getByRole("textbox", { name: t.field }).fill("100");
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.sponsor }).click();
  await main.getByRole("link", { name: t.dashboard }).click();
  await expect(page).toHaveURL(`/${locale}/sponsors/dashboard`);
}
