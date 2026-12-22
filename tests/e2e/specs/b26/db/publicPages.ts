import { expect, type Page } from "@playwright/test";

import { texts } from "../../b19/login";
import { dashboardCard, sponsorCard } from "../../donate/b54t/sponsor";
import { seeAllCards } from "../../seeAll";

/** Keeps a sponsorship of the campaign in the storage of the tab, as a confirmation does (B-15). */
export async function storeSponsorship(page: Page, campaignId: string) {
  const parts = [{ campaignId, amount: 100 }];
  const value = JSON.stringify({ ref: { reference: "ref", amount: 100, parts } });
  await page.evaluate((stored) => sessionStorage.setItem("pawkind-sponsorships", stored), value);
}

/** Discover, the campaign page, /sponsors and the sponsor dashboard show the campaign, or do not show it. */
export async function expectOnPublicPages(page: Page, { name, slug }: { name: string; slug: string }, shows: boolean) {
  const count = shows ? 1 : 0;
  await page.goto("/en");
  await seeAllCards(page);
  await expect(page.getByRole("main").getByRole("link", { name, exact: true })).toHaveCount(count);
  await page.goto(`/en/campaigns/${slug}`);
  const h1 = shows ? name : texts.en.Campaign.notFoundTitle;
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1);
  await page.goto("/en/sponsors");
  await expect(sponsorCard(page, name)).toHaveCount(count);
  await page.goto("/en/sponsors/dashboard");
  await expect(dashboardCard(page, name)).toHaveCount(count);
}
