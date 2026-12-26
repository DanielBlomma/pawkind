import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { discoverCard } from "../../b66/public";
import { recordsWithId } from "../../donate/db";
import { raisedOnPage, row } from "../../donate/journey/steps";
import { expectRows, pay, typeAmount } from "../pay";
import { cases, picture } from "../proof";
import { test } from "../published";
import { expectDonatePage, heading, main, pushDonate } from "../steps";

// B-194 criteria 1 to 3 at each width: a donor gives RM 25.50 from Discover.
for (const { viewport, locale } of cases) {
  test(`${viewport.width} /${locale}: Donate, the receipt and the new raised amount`, async ({ page, browser, shown }) => {
    const [t, campaign, { id, title }] = [texts[locale].Donate, shown[locale], shown[locale]];
    await page.setViewportSize(viewport);
    await (await discoverCard(page, locale, id)).getByRole("link", { name: title }).click();
    await expect(heading(page)).toHaveText(title);
    const before = await raisedOnPage(page);

    await pushDonate(page, locale, campaign.animal);
    await expectDonatePage(page, locale, campaign);
    await picture(page, "k1", locale);

    await typeAmount(page, locale, "25.50");
    await expectRows(page, locale, "25.50", campaign);
    const reference = await pay(page, locale, id);
    await expectRows(page, locale, "25.50", campaign);
    await expect(row(page, t.receiptReference)).toHaveText(reference);
    expect(recordsWithId(reference)).toEqual([{ reference, campaignId: id, amount: 25.5, method: "duitnow_qr" }]);
    await picture(page, "k2", locale);

    await main(page).getByRole("link", { name: t.backToCampaign }).click();
    await expect.poll(() => raisedOnPage(page)).toBe(before + 25.5);
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto(`/${locale}/campaigns/${id}`);
    expect(await raisedOnPage(visitor)).toBe(before + 25.5);
    await picture(page, "k3", locale);
  });
}
