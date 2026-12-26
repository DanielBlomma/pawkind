import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { pictures } from "../../b22t/picture";
import { progressText } from "../../campaignText";
import { recordsWithId } from "../../donate/db";
import { raisedOnPage } from "../../donate/journey/steps";
import { test } from "../member";
import { pay } from "../pay";
import { expectNames, openDonate, openReview } from "../steps";

// B-194 criteria 1 to 3: a donor gives RM 20 to an approved campaign of a member, from its Donate button to the receipt.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale}: Donate, the review, the receipt and the new raised amount of a member`, async ({ page, member }) => {
    const { id, title, animal, target } = locale === "ms" ? member.translated : member.campaign;
    const shown = { id, title, animal: animal.name, shelter: member.shelter };
    const heading = page.getByRole("heading", { level: 1 });
    const picture = async (name: string) => void (locale === "en" && (await pictures(page, name)));
    await page.goto(`/${locale}/campaigns/${id}`);
    await expect(heading).toHaveText(title);
    const before = await raisedOnPage(page);

    await openDonate(page, locale, shown);
    await picture("k1");
    await openReview(page, locale, shown);
    const reference = await pay(page, locale, id);
    await expect(heading).toHaveText(texts[locale].Donate.receiptTitle);
    await expectNames(page, locale, shown);
    expect(recordsWithId(reference)).toEqual([{ reference, campaignId: id, amount: 20, method: "duitnow_qr" }]);
    await picture("k2");

    await page.getByRole("main").getByRole("link", { name: texts[locale].Donate.backToCampaign }).click();
    await expect(page.locator(".campaign-progress-text").first()).toHaveText(progressText(locale, before + 20, target));
    expect(await raisedOnPage(page)).toBe(before + 20);
    await picture("k3");
  });
}
