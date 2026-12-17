import { expect, test } from "@playwright/test";

import { formatMoney } from "../../../apps/web/lib/money";
import { card, expectDonations, locales, messages, published } from "./b14";

// B-14 K3 and decision #2330: a simulated donation does not change the demo donations or the raised amount.
for (const locale of locales) {
  const text = messages[locale];
  const milo = published.find((campaign) => campaign.id === "milo-vaccines")!;

  test(`${locale}: a simulated donation does not change the list or the raised amount`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
    await page.getByRole("button", { name: text.Donate.confirm }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/campaigns/milo-vaccines/donate/receipt\\?ref=SIM-`));

    await page.goto(`/${locale}/shelters`);
    await expectDonations(page, locale);
    await expect(card(page, milo.name[locale]).locator("tfoot td")).toHaveText(formatMoney(120, locale));

    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    const progress = text.Campaign.progress
      .replace("{raised}", formatMoney(120, locale))
      .replace("{target}", formatMoney(500, locale))
      .replace("{percent}", new Intl.NumberFormat(locale, { style: "percent" }).format(0.24));
    await expect(page.getByRole("main").getByText(progress, { exact: true })).toBeVisible();
  });
}
