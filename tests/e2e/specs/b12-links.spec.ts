import { expect, test } from "@playwright/test";

import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import { locales } from "./b12t";

/** B-12: a published card opens its public page, and the keyboard reaches each link of the published cards. */
for (const locale of locales) {
  test(`${locale}: a published campaign opens its public page`, async ({ page }) => {
    const published = dashboardCampaigns.find((campaign) => campaign.status === "published")!;
    await page.goto(`/${locale}/shelters/demo`);
    await page.getByRole("link", { name: published.name[locale] }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${published.id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(published.name[locale]);
  });

  test(`${locale}: the keyboard reaches each published campaign link`, async ({ page }) => {
    await page.goto(`/${locale}/shelters/demo`);
    const links = page.locator("main li a");
    const count = await links.count();
    const reached = new Set<string>();
    for (let step = 0; step < 40 && reached.size < count; step++) {
      await page.keyboard.press("Tab");
      const href = await page.evaluate(() => (document.activeElement?.closest("main li a") as HTMLAnchorElement | null)?.getAttribute("href"));
      if (href) reached.add(href);
    }
    expect(reached.size).toBe(count);
  });
}
