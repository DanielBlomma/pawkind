import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { section } from "../b31t/page";

/** Opens the sponsor page and waits for the hydration. */
export async function openSponsors(page: Page, locale: Loc) {
  await page.goto(`/${locale}/sponsors`);
  await expect(typeOfHelp(page, locale)).toBeEnabled();
}

export const typeOfHelp = (page: Page, locale: Loc) =>
  page.getByRole("combobox", { name: texts[locale].Browse.causeLabel });

/** The card of the campaign in the full list. */
export const fullCard = (page: Page, id: string) =>
  page.locator(".sponsor-list > li").filter({ has: page.locator(`input[value="${id}"]`) });

/** The card with this campaign name in "Recommended for you". */
export const recommendedCard = (page: Page, locale: Loc, name: string) =>
  section(page, locale).locator("ol > li").filter({ has: page.getByRole("heading", { level: 3, name, exact: true }) });
