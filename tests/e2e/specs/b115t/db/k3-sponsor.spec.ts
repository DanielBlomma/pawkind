import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { row } from "../../b16/row";
import { recordsOfAmount } from "../../b31/db";
import { newAmount, uuid } from "../../b31/texts";
import { test } from "../../consoleErrors";
import { expectNoScroll } from "../../donate/b21t/seen";
import { campaigns, messages, sponsor, widths } from "./flow";

// B-115 K3: a normal sponsorship from the sponsor pages still works, with the rate limit on POST /sponsorships.
for (const [locale, width] of widths) {
  test(`B-115 K3 /${locale} at ${width}: a normal sponsorship gives the confirmation and one record`, async ({ page }) => {
    const t = messages[locale].Sponsors;
    await page.setViewportSize({ width, height: 900 });
    const amount = newAmount();
    await sponsor(page, locale, amount);

    await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/confirmation\\?ref=${uuid}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.confirmationTitle);
    await expect(row(page, t.payment)).toHaveText(t.simulatedLabel);
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
    const reference = new URL(page.url()).searchParams.get("ref")!;
    expect(recordsOfAmount(amount)).toEqual([{ reference, amount, campaignIds: campaigns }]);
    await expectNoScroll(page, width);
    if (locale === "en" && width === 1280) await proof(page, "k3");
  });
}
