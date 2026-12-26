import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { test } from "../../b194/member";
import { row } from "../../donate/journey/steps";
import { expectRows, pay, typeAmount } from "../pay";
import { expectDonatePage, heading, main, pushDonate } from "../steps";

// B-194: both ways back from the review, a reload of the receipt and the Sponsor link, for a member campaign.
for (const locale of locales) {
  test(`/${locale}: Back keeps the amount, a reload keeps the receipt, and Sponsor opens`, async ({ page, member }) => {
    const { id, title, animal } = locale === "ms" ? member.translated : member.campaign;
    const [t, shown] = [texts[locale].Donate, { id, title, animal: animal.name, shelter: member.shelter }];
    await page.goto(`/${locale}/campaigns/${id}`);
    await pushDonate(page, locale, animal.name);
    await typeAmount(page, locale, "1,250");
    await expectRows(page, locale, "1,250", shown);
    for (const back of [() => page.goBack(), () => main(page).getByRole("link", { name: t.backToAmount }).click()]) {
      await back();
      await expectDonatePage(page, locale, shown);
      await expect(main(page).getByLabel(t.otherLabel)).toHaveValue("1250");
      await main(page).getByRole("button", { name: t.continue }).click();
      await expectRows(page, locale, "1,250", shown);
    }

    const reference = await pay(page, locale, id);
    expect((await page.reload())?.status()).toBe(200);
    await expect(row(page, t.receiptReference)).toHaveText(reference);
    await expectRows(page, locale, "1,250", shown);

    await main(page).getByRole("link", { name: { en: "Sponsor", ms: "Taja" }[locale], exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/${id}/sponsor`);
    expect((await page.reload())?.status()).toBe(200);
    await expect(heading(page)).toHaveText({ en: `Sponsor ${animal.name}`, ms: `Taja ${animal.name}` }[locale]);
  });
}
