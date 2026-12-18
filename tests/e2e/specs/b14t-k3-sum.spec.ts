import { expect } from "@playwright/test";

import { formatMoney } from "../../../apps/web/lib/money";
import { card, published, sum } from "./b14";
import { test } from "./consoleErrors";
import { locales, texts } from "./b14t";
import { amountOf } from "./b14t-k3-sum";

// B-14 K3: the raised amount on the dashboard is the sum of the listed donations. The donation test is in
// donate/b14t-k3-donate.spec.ts.
for (const locale of locales) {
  test(`${locale}: each Raised on the dashboard is the sum of the amounts that its table lists`, async ({ page }) => {
    await page.goto(`/${locale}/shelters/demo`);
    for (const campaign of published) {
      const table = card(page, campaign.name[locale]).getByRole("table", { name: texts[locale].Shelter.donationsTitle });
      const rows = await table.locator("tbody tr td:nth-child(2)").allInnerTexts();
      const total = rows.map(amountOf).reduce((a, b) => a + b, 0);
      expect(total, campaign.id).toBe(sum(campaign.id));
      await expect(table.locator("tfoot td")).toHaveText(formatMoney(total, locale));
    }
  });
}
