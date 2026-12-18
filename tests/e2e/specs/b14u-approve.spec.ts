import { expect, test } from "@playwright/test";

import { noConsoleErrors } from "./b12t";
import { card, published } from "./b14";
import { locales, milo, texts, toPreview } from "./b14u";
import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";

// B-14 K4: an update without "Approve and publish" does not show to donors.
for (const locale of locales) {
  test(`${locale}: an update in the preview, also after Change, does not show on the campaign page`, async ({ page }) => {
    const check = noConsoleErrors(page);
    const t = texts[locale].Update;
    const text = `Not approved (${locale})`;
    await toPreview(page, locale, text, true);
    await page.getByRole("main").getByRole("button", { name: t.change }).click();
    await expect(page.getByRole("main").getByLabel(t.textLabel)).toHaveValue(text);
    await page.goto(`/${locale}/campaigns/${milo.id}`);
    await expect(page.locator("main .campaign-updates")).toBeVisible();
    await expect(page.getByRole("main").getByText(text)).toHaveCount(0);
    expect(await page.evaluate(() => sessionStorage.getItem("pawkind-campaign-updates"))).toBeNull();
    check();
  });

  test(`${locale}: only a published card has Write update`, async ({ page }) => {
    await page.goto(`/${locale}/shelters/demo`);
    const write = texts[locale].Shelter.writeUpdate;
    await expect(page.getByRole("main").getByRole("link", { name: write })).toHaveCount(published.length);
    for (const campaign of dashboardCampaigns) {
      const links = card(page, campaign.name[locale]).getByRole("link", { name: write });
      await expect(links, campaign.id).toHaveCount(campaign.status === "published" ? 1 : 0);
    }
  });
}
