import { expect } from "@playwright/test";

import { proof } from "../b12t-proof";
import { row } from "../b16/row";
import { recordsOfAmount } from "../b31/db";
import { locales, newAmount, texts, uuid } from "../b31/texts";
import { test } from "../consoleErrors";
import { raisedById as raised } from "./data";

// B-31 K4: a double push on Confirm makes one simulated record in the API. A reload, Back and Forward make no second
// record. The confirmation shows Simulated, and the public raised amount does not change (#2329).
for (const locale of locales) {
  test(`B-31 K4 /${locale}: a double push makes one record with Simulated, and raised does not change`, async ({ page, request }) => {
    const t = texts[locale];
    const before = await raised(request);
    const amount = newAmount();
    const query = `campaigns=lucky-rescue,putih-food&amount=${amount}`;
    await page.goto(`/${locale}/sponsors?${query}`);
    await page.goto(`/${locale}/sponsors/review?${query}`);
    const confirm = page.getByRole("button", { name: t.confirm });
    await expect(confirm).toBeEnabled();
    await confirm.dblclick();

    await expect(page).toHaveURL(new RegExp(`/${locale}/sponsors/confirmation\\?ref=${uuid}$`));
    const reference = new URL(page.url()).searchParams.get("ref")!;
    const one = [{ reference, amount, campaignIds: ["lucky-rescue", "putih-food"] }];
    expect(recordsOfAmount(amount)).toEqual(one);
    await expect(row(page, t.payment)).toHaveText(t.simulatedLabel);
    await expect(page.locator(".donate-notice")).toContainText(t.simulatedLabel);
    await proof(page, locale === "en" ? "k4" : "k4-ms");

    await page.reload();
    await expect(row(page, t.payment)).toHaveText(t.simulatedLabel);
    await page.goBack();
    await page.goForward();
    await expect(page).toHaveURL(`/${locale}/sponsors/confirmation?ref=${reference}`);
    expect(recordsOfAmount(amount)).toEqual(one);
    expect(await raised(request)).toEqual(before);
  });
}
