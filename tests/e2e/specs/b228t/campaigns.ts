import { expect, type Page } from "@playwright/test";

import { fill, messages, type Locale } from "../campaignText";
import { seeAll, tryAgain } from "./seen";

const titles = {
  en: ["Vaccines for Milo", "Leg surgery for Bella", "Fresh food for Coco", "A safe place for Lucky"],
  ms: ["Vaksin untuk Milo", "Pembedahan kaki untuk Bella", "Makanan segar untuk Coco", "Tempat selamat untuk Lucky"],
};
const milo = { en: "RM 120 raised of RM 500", ms: "RM 120 dikumpul daripada RM 500" };

/** The story has the seed amount of Milo, and the list has the first four seed campaigns and the button for all 8. */
export async function expectCampaigns(page: Page, locale: Locale) {
  const t = messages(locale).Browse;
  const amount = page.locator("#story .story-amount");
  await seeAll(amount, 1);
  await expect(amount).toContainText(milo[locale]);
  await seeAll(page.locator(".browse-list > li"), 4);
  await expect(page.locator(".browse-list .browse-link")).toHaveText(titles[locale]);
  await seeAll(page.getByRole("button", { name: fill(t.seeAll, { count: "8" }) }), 1);
  await expect(page.getByText(t.loadError)).toHaveCount(0);
  await expect(tryAgain(page, locale, "#campaigns")).toHaveCount(0);
}

/** The story and the list have the load error, the list has Try again, and no campaign shows. */
export async function expectNoCampaigns(page: Page, locale: Locale) {
  const { loadError } = messages(locale).Browse;
  await seeAll(page.locator("#story").getByText(loadError), 1);
  await seeAll(page.locator("#campaigns").getByText(loadError), 1);
  await seeAll(tryAgain(page, locale, "#campaigns"), 1);
  await expect(page.locator(".browse-list > li, .story-amount, .list-see-all")).toHaveCount(0);
}
