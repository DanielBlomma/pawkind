import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { accountForm } from "../b119/account";
import { donate, newEmail, password, texts } from "../b119/donor";
import { donorAccounts } from "./db";

// B-119 K2 error cases: the form refuses wrong input with a clear alert on the field, and makes no account.
const t = texts.en;

test("an empty field, an email without @ and a short password give an alert and no account", async ({ page }) => {
  const email = newEmail();
  await donate(page);
  const form = accountForm(page);
  await expect(form.submit).toBeEnabled();
  const cases = [
    ["", password, t.Donor.errorEmpty, form.email],
    [email, "", t.Donor.errorEmpty, form.password],
    ["donor.example.org", password, t.Donor.errorEmail, form.email],
    [email, "elevenchars", t.Donor.errorShort, form.password],
  ] as const;
  for (const [address, secret, error, field] of cases) {
    await form.email.fill(address);
    await form.password.fill(secret);
    await form.submit.click();
    await expect(form.part.getByRole("alert")).toHaveText(error);
    await expect(field).toBeFocused();
  }
  expect(donorAccounts(email)).toBe(0);
  await page.goto("/en/my-animals");
  await expect(page.getByRole("main")).toContainText(t.Donor.loginNeeded);
});
