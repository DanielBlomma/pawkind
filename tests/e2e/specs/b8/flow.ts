import { expect, type Page } from "@playwright/test";

import type { CampaignView } from "../../../../apps/web/lib/campaigns";
import { formatMoney } from "../../../../apps/web/lib/money";
import { fill, type Locale, messages } from "../campaignText";

// K3: the Donate button opens the donation flow for this campaign.
export async function expectFlowOf(page: Page, locale: Locale, { campaign, animal, shelter }: CampaignView) {
  const t = messages(locale).Donate;
  await expect(page).toHaveURL(`/${locale}/campaigns/${campaign.id}/donate`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(fill(t.title, { animal: animal.name }));
  await expect(page.getByText(fill(t.recipient.replace(/<\/?n>/g, ""), { campaign: campaign.name[locale], shelter: shelter.name }), { exact: true })).toBeVisible();
}

export async function expectReviewOf(page: Page, locale: Locale, { campaign, shelter }: CampaignView) {
  const t = messages(locale).Donate;
  await page.getByRole("radio", { name: formatMoney(20, locale) }).check();
  await page.getByRole("button", { name: t.continue }).click();
  await expect(page).toHaveURL(`/${locale}/campaigns/${campaign.id}/donate/review?amount=20`);
  await expect(page.locator(".donate-summary dd")).toHaveText([formatMoney(20, locale), t.changeAmount, campaign.name[locale], shelter.name]);
}
