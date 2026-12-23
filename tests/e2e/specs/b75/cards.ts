import { expect, type Locator } from "@playwright/test";

import type { Loc, PageData } from "./shelter";

/** The campaigns of the page are the same cards as Discover: one per published campaign, with its link. */
export async function expectCards(main: Locator, data: PageData, locale: Loc) {
  const cards = main.locator("#campaigns .browse-card");
  await expect(cards.locator(".card-title")).toHaveText(data.campaigns.map((campaign) => campaign.name[locale]));
  for (const campaign of data.campaigns) {
    const link = cards.getByRole("link", { name: campaign.name[locale] });
    await expect(link).toHaveAttribute("href", `/${locale}/campaigns/${campaign.id}`);
  }
  await expect(main.locator(".shelter-stats dd").first()).toHaveText(String(data.campaigns.length));
}
