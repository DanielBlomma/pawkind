import { expect } from "@playwright/test";

import { recordsOfAmount } from "../../b31/db";
import { newAmount, uuid } from "../../b31/texts";
import { test } from "../../consoleErrors";
import { expectNoScroll } from "../../donate/b21t/seen";
import { countOf, fillCount, newAddress } from "./count";
import { extra, messages, sponsor, widths } from "./flow";

// B-115: the web server sends the browser address, so the limit is per browser. A full count shows the alert.
for (const [locale, width] of widths) {
  test(`B-115 /${locale} at ${width}: a full count shows the too-many alert; another address then confirms`, async ({ page }) => {
    const t = messages[locale].Sponsors;
    await page.setViewportSize({ width, height: 900 });
    const [first, second] = [newAddress(), newAddress()];
    const full = fillCount(first);
    await page.setExtraHTTPHeaders({ "x-forwarded-for": first });
    const amount = newAmount();
    await sponsor(page, locale, amount);

    await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.apiTooMany);
    await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/review\\?.*&key=${uuid}$`));
    await expect(page.getByRole("heading", { name: t.confirmationTitle })).toHaveCount(0);
    expect([recordsOfAmount(amount), countOf(first)]).toEqual([[], full]);
    await expectNoScroll(page, width);
    await page.screenshot({ path: extra(`limit-${locale}-${width}`), fullPage: true });

    // The same browser on another network: a new count.
    await page.setExtraHTTPHeaders({ "x-forwarded-for": second });
    await page.getByRole("button", { name: t.confirm }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/confirmation\\?ref=${uuid}$`));
    expect(recordsOfAmount(amount)).toHaveLength(1);
    expect([countOf(first), countOf(second)]).toEqual([full, 1]);
  });
}
