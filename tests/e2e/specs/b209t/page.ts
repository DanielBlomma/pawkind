import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { section } from "../b31t/page";
import type { Campaign } from "./campaigns";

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

/** The user sees the name and the purpose in the full list, and the heading when the campaign is a recommendation. */
export async function expectCampaign(page: Page, locale: Loc, { id, text }: Campaign, recommended: boolean) {
  const { name, purpose } = text[locale];
  await expect(fullCard(page, id)).toHaveCount(1);
  for (const words of [name, purpose]) await expectSeen(fullCard(page, id).getByText(words, { exact: true }));
  const card = recommendedCard(page, locale, name);
  await expect(card).toHaveCount(recommended ? 1 : 0);
  if (recommended) await expectSeen(card.getByRole("heading", { level: 3 }));
}
