import { expect, test } from "@playwright/test";

import { fillSteps } from "./b12t-flow";
import { card, published } from "./b14";
import { locales, main, texts } from "./b14t";
import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";

// B-14 K4 (#2330): only published campaigns get updates. A Draft or a campaign In review has no update action.
const notPublished = dashboardCampaigns.filter((campaign) => campaign.status !== "published");

for (const locale of locales) {
  test(`${locale}: a Draft, In review and a new Draft have no Write update, and their update address has no form`, async ({ page }) => {
    const t = texts[locale];
    expect(notPublished.map((campaign) => campaign.status).sort()).toEqual(["draft", "inReview"]);
    await fillSteps(page, locale);
    await main(page).getByRole("button", { name: t.NewCampaign.continue }).click();
    await main(page).getByRole("button", { name: t.NewCampaign.save }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    const write = main(page).getByRole("link", { name: t.Shelter.writeUpdate });
    await expect(write).toHaveCount(published.length);
    for (const campaign of notPublished) {
      await expect(card(page, campaign.name[locale]).getByRole("link", { name: t.Shelter.writeUpdate })).toHaveCount(0);
    }
    const newId = await page.evaluate(() => JSON.parse(sessionStorage.getItem("pawkind-new-campaigns")!)[0].id as string);
    for (const id of [...notPublished.map((campaign) => campaign.id), newId]) {
      await page.goto(`/${locale}/campaigns/${id}/update`);
      await expect(main(page).getByRole("heading", { level: 1 }), id).not.toHaveText(t.Update.title);
      await expect(main(page).locator("textarea, input[type=file]"), id).toHaveCount(0);
      await expect(main(page).getByRole("button", { name: t.Update.publish }), id).toHaveCount(0);
    }
  });
}
