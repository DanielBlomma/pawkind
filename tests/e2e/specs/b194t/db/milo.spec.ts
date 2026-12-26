import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { recordsWithId } from "../../donate/db";
import { raisedOnPage } from "../../donate/journey/steps";
import { expectRows, pay, typeAmount } from "../pay";
import { expectDonatePage, main, pushDonate } from "../steps";

// B-194: the flow of a demo campaign is the same as before. This test passes on the base before B-194 too.
const shelter = "Paws Haven KL";
const milo = {
  en: { id: "milo-vaccines", title: "Vaccines for Milo", animal: "Milo", shelter, back: "Back to the campaign", follow: "Follow this animal" },
  ms: { id: "milo-vaccines", title: "Vaksin untuk Milo", animal: "Milo", shelter, back: "Kembali ke kempen", follow: "Ikuti haiwan ini" },
};
for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: the full donation of milo-vaccines, and Follow keeps the id milo`, async ({ page }) => {
    const { back, follow, ...shown } = milo[locale];
    await page.goto(`/${locale}/campaigns/milo-vaccines`);
    const before = await raisedOnPage(page);
    await pushDonate(page, locale, "Milo");
    await expectDonatePage(page, locale, shown);
    await typeAmount(page, locale, "25.50");
    await expectRows(page, locale, "25.50", shown);
    const reference = await pay(page, locale, "milo-vaccines");
    await expectRows(page, locale, "25.50", shown);
    expect(recordsWithId(reference)).toEqual([{ reference, campaignId: "milo-vaccines", amount: 25.5, method: "duitnow_qr" }]);
    await main(page).getByRole("button", { name: follow, exact: true }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("pawkind-follows"))).toBe('["milo"]');
    await main(page).getByRole("link", { name: back }).click();
    await expect.poll(() => raisedOnPage(page)).toBe(before + 25.5);
  });
}
