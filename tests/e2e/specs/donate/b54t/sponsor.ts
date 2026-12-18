import { expect, type Page } from "@playwright/test";

import { texts, type Locale } from "./texts";

/** The card of a campaign on /sponsors, found by the name of its checkbox. */
export const sponsorCard = (page: Page, name: string) =>
  page.getByRole("main").locator("li").filter({ has: page.getByRole("checkbox", { name, exact: true }) });

/** The card of a campaign on the sponsor dashboard. */
export const dashboardCard = (page: Page, name: string) => page.locator(".sponsor-list > li").filter({ hasText: name });

/** On /sponsors: select the campaigns, type the amount, confirm, and open the sponsor dashboard. */
export async function sponsor(page: Page, locale: Locale, names: string[], amount: string) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await page.goto(`/${locale}/sponsors`);
  for (const name of names) await main.getByRole("checkbox", { name, exact: true }).check();
  await main.getByRole("textbox", { name: t.field }).fill(amount);
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.sponsor }).click();
  await main.getByRole("link", { name: t.dashboard }).click();
  await expect(page).toHaveURL(`/${locale}/sponsors/dashboard`);
}
