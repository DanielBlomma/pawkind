import { expect, test } from "@playwright/test";

import { formatMoney } from "../../../apps/web/lib/money";
import { card, published, sum } from "./b14";
import { locales, milo, publish, texts, toPreview } from "./b14t";
import { amountOf, donate, raisedTexts } from "./b14t-k3-sum";

// B-14 K3: the raised amount is the sum of the listed donations, and simulated donations and updates do not change it.
for (const locale of locales) {
  test(`${locale}: each Raised on the dashboard is the sum of the amounts that its table lists`, async ({ page }) => {
    await page.goto(`/${locale}/shelters`);
    for (const campaign of published) {
      const table = card(page, campaign.name[locale]).getByRole("table", { name: texts[locale].Shelter.donationsTitle });
      const rows = await table.locator("tbody tr td:nth-child(2)").allInnerTexts();
      const total = rows.map(amountOf).reduce((a, b) => a + b, 0);
      expect(total, campaign.id).toBe(sum(campaign.id));
      await expect(table.locator("tfoot td")).toHaveText(formatMoney(total, locale));
    }
  });

  test(`${locale}: donations of RM 20 and RM 10,000 and a published update do not change the raised amount`, async ({ page }) => {
    const before = await raisedTexts(page, locale);
    expect(before.money).toContain(formatMoney(sum(milo.id), locale));
    expect(before.discover).toBe(before.progress);
    await donate(page, locale, "20");
    await donate(page, locale, "10000");
    await toPreview(page, locale, "An update");
    await publish(page, locale);
    expect(await raisedTexts(page, locale)).toEqual(before);
  });
}
