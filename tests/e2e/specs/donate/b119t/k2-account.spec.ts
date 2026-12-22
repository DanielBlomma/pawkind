import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { logInDonor, signUp } from "../b119/account";
import { newEmail, texts } from "../b119/donor";
import { rm } from "../receipt/helpers";
import { receiptRef } from "../steps";
import { accountOfReceipt } from "./db";
import { shot } from "./shot";

// B-119 K2: an account on the receipt keeps the receipt, also after Log out and a new login.
for (const width of [1280, 390]) {
  test(`${width}: an account on the receipt keeps the receipt after Log out and a new login`, async ({ page }) => {
    const t = texts.en;
    const email = newEmail();
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/milo-vaccines/donate/review?amount=37");
    await page.getByRole("button", { name: t.Donate.paid }).click();
    const reference = await receiptRef(page);
    expect(accountOfReceipt(reference)).toBe("");
    await signUp(page, email);
    expect(accountOfReceipt(reference)).toBe(email);
    await page.locator(".donor-account").getByRole("link", { name: t.Donor.myAnimalsLink }).click();
    await page.getByRole("button", { name: t.Shelter.logOut }).click();
    await expect(page).toHaveURL("/en");
    await page.goto("/en/my-animals");
    await expect(page.getByRole("main")).toContainText(t.Donor.loginNeeded);

    await logInDonor(page, email);
    const day = new Intl.DateTimeFormat("en-MY", { dateStyle: "long", timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
    const donation = page.locator("#donor-donations + ul > li");
    await expect(donation).toHaveCount(1);
    await expect(donation).toContainText(`${rm("37")} to Vaccines for Milo`);
    await expect(donation.locator("time")).toHaveText(`${day} (Malaysia time)`);
    await shot(page, `k2-${width}`);
  });
}
