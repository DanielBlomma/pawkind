import { expect, type Locator, type Page } from "@playwright/test";

import { campaigns } from "../../../apps/web/lib/campaigns";
import { formatDate } from "../../../apps/web/lib/date";
import { formatMoney } from "../../../apps/web/lib/money";
import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

/** Helpers of the B-14 tests. The sums come from the fixture, not from the app. */

export const messages = { en, ms };
export const locales = ["en", "ms"] as const;
export type Loc = (typeof locales)[number];
export const published = dashboardCampaigns.filter((campaign) => campaign.status === "published");

const donationsOf = (id: string) => campaigns.find((campaign) => campaign.id === id)!.donations;
export const sum = (id: string) => donationsOf(id).reduce((total, donation) => total + donation.amount, 0);

/** The dashboard card with this campaign name. */
export function card(page: Page, name: string): Locator {
  return page.locator("main li").filter({ has: page.getByRole("heading", { level: 3, name, exact: true }) });
}

function rowTexts(id: string, locale: Loc) {
  const donations = donationsOf(id);
  if (donations.length === 0) return [messages[locale].Shelter.noDonations];
  return donations.map((donation) => formatDate(donation.date, locale) + formatMoney(donation.amount, locale));
}

/** Each published card shows its donations and their sum. */
export async function expectDonations(page: Page, locale: Loc) {
  const text = messages[locale].Shelter;
  for (const campaign of published) {
    const table = card(page, campaign.name[locale]).getByRole("table", { name: text.donationsTitle });
    await expect(table.locator("tbody tr")).toHaveText(rowTexts(campaign.id, locale));
    await expect(table.locator("tfoot tr")).toHaveText(text.raised + formatMoney(sum(campaign.id), locale));
  }
}
