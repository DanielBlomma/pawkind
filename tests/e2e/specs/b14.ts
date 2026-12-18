import { expect, type Locator, type Page } from "@playwright/test";

import { campaigns } from "../../../apps/web/lib/campaigns";
import { formatDate } from "../../../apps/web/lib/date";
import { formatMoney } from "../../../apps/web/lib/money";
import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

/** Helpers of the B-14 tests. The API seed has the donations of the fixture. */

export const messages = { en, ms };
export const locales = ["en", "ms"] as const;
export type Loc = (typeof locales)[number];
export const published = dashboardCampaigns.filter((campaign) => campaign.status === "published");

const donationsOf = (id: string) => campaigns.find((item) => item.id === id)!.donations;
export const sum = (id: string) => donationsOf(id).reduce((total, row) => total + row.amount, 0);

/** The dashboard card with this campaign name. */
export function card(page: Page, name: string): Locator {
  return page.locator("main li").filter({ has: page.getByRole("heading", { level: 3, name, exact: true }) });
}

/** The seed rows of a campaign: date, Demo, amount. */
export const seedRows = (id: string, locale: Loc) =>
  donationsOf(id).map((row) => formatDate(row.date, locale) + "Demo" + formatMoney(row.amount, locale));

/** Before a donation, each published card shows only the seed rows and their sum. */
export async function expectDonations(page: Page, locale: Loc) {
  const text = messages[locale].Shelter;
  for (const campaign of published) {
    const table = card(page, campaign.name[locale]).getByRole("table", { name: text.donationsTitle });
    const rows = seedRows(campaign.id, locale);
    await expect(table.locator("tbody tr")).toHaveText(rows.length ? rows : [text.noDonations]);
    await expect(table.locator("tfoot tr")).toHaveText(text.raised + formatMoney(sum(campaign.id), locale));
  }
}
