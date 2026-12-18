import type { Page } from "@playwright/test";

import { dashboardCard, sponsorCard } from "./sponsor";
import type { Locale } from "./texts";

const progress = ".campaign-progress-text";

/** The progress texts of the campaign page, the sponsor page and the sponsor dashboard, for each campaign. */
export async function pageProgress(page: Page, locale: Locale, ids: readonly string[], names: string[]) {
  const texts: string[] = [];
  for (const [index, id] of ids.entries()) {
    await page.goto(`/${locale}/campaigns/${id}`);
    texts.push(await page.getByRole("main").locator(progress).innerText());
    await page.goto(`/${locale}/sponsors`);
    texts.push(await sponsorCard(page, names[index]).locator(progress).innerText());
    await page.goto(`/${locale}/sponsors/dashboard`);
    texts.push(await dashboardCard(page, names[index]).locator(progress).innerText());
  }
  return texts;
}
