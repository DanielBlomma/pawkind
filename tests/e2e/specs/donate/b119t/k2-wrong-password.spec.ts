import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { logInDonor, signUp } from "../b119/account";
import { donate, newEmail, password, texts } from "../b119/donor";

// B-119 K2 error case: a wrong password at the login gives no login.
const t = texts.en;

test("a wrong password at the login gives an alert and no login", async ({ page }) => {
  const email = newEmail();
  await donate(page);
  await signUp(page, email);
  await page.goto("/en/my-animals");
  await page.getByRole("button", { name: t.Shelter.logOut }).click();
  await expect(page).toHaveURL("/en");
  await page.goto("/en/shelters/login");
  const main = page.getByRole("main");
  await expect(main.getByRole("button", { name: t.Login.submit })).toBeEnabled();
  await main.getByLabel(t.Login.email, { exact: true }).fill(email);
  await main.getByLabel(t.Login.password, { exact: true }).fill(`${password}x`);
  await main.getByRole("button", { name: t.Login.submit }).click();
  await expect(main.getByRole("alert")).toHaveText(t.Login.errorWrong);
  await expect(page).toHaveURL("/en/shelters/login");
  await page.goto("/en/my-animals");
  await expect(page.getByRole("main")).toContainText(t.Donor.loginNeeded);
  await logInDonor(page, email);
});
