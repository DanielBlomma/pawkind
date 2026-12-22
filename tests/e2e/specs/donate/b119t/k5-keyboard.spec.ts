import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { accountForm, logInDonor } from "../b119/account";
import { donate, emptyAccount, newEmail, texts } from "../b119/donor";
import { tabTo } from "../receipt/helpers";
import { typeAccount } from "./keys";
import { reachEach } from "./reach";

// B-119 K5: only the keyboard makes the account on the receipt and reaches each control of the new pages.
for (const width of [1280, 390]) {
  test(`${width}: the keyboard reaches each control of the account part and of My animals`, async ({ page }) => {
    const t = texts.en;
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/my-animals");
    await reachEach(page);
    await donate(page);
    const form = accountForm(page);
    await expect(form.submit).toBeEnabled();
    await typeAccount(page, await emptyAccount());
    await expect(form.part.getByRole("alert")).toContainText(t.Donor.errorTaken);
    await reachEach(page);
    await typeAccount(page, newEmail());
    await expect(page.locator(".donor-done")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(form.part.getByRole("link", { name: t.Donor.myAnimalsLink })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/en/my-animals");
    await expect(page.locator("#donor-animals + ul > li")).toHaveCount(1);
    await reachEach(page, t.Nav.myAnimals);
    await tabTo(page, page.getByRole("button", { name: t.Shelter.logOut }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/en");
    await logInDonor(page, await emptyAccount());
    await expect(page.getByRole("main")).toContainText(t.Donor.empty);
    await reachEach(page, t.Nav.myAnimals);
  });
}
