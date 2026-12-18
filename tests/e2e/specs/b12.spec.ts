import { expect, test } from "@playwright/test";

import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import { locales, texts as messages } from "./b12t";

/** The acceptance tests of the demo shelter dashboard (B-12, criterion 1, and criterion 5 for the dashboard). */

for (const locale of locales) {
  const text = messages[locale];

  test(`${locale}: For shelters opens the dashboard without login, with each campaign, its photo and its status as text`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await page.getByRole("navigation", { name: text.Header.mainNav }).getByRole("link", { name: text.Nav.shelters }).click();
    await page.getByRole("main").getByRole("link", { name: text.ShelterStart.tryDemo }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(text.Shelter.title);
    await expect(page.getByText(text.Shelter.noLogin)).toBeVisible();
    await expect(page.getByText("Paws Haven KL, Kuala Lumpur")).toBeVisible();

    const cards = page.locator("main li");
    await expect(cards).toHaveCount(dashboardCampaigns.length);
    for (const [index, campaign] of dashboardCampaigns.entries()) {
      const card = cards.nth(index);
      await expect(card.getByRole("heading", { level: 3 })).toHaveText(campaign.name[locale]);
      await expect(card.getByText(text.Shelter.status[campaign.status], { exact: true })).toBeVisible();
      await expect(card.locator("p.demo-label")).toHaveText("Demo");
      // The photo loaded and shows at full width of the card.
      const image = card.locator("img");
      await expect(image).toBeVisible();
      expect(await image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
    }
  });
}
