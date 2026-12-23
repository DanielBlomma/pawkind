import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { accountForm, signUp } from "./account";
import { donate, newEmail, password, texts } from "./donor";

for (const locale of ["en", "ms"] as const) {
  test(`${locale}: an email with an account gives a clear alert with a link to the login, which opens My animals`, async ({ browser }) => {
    const t = texts[locale];
    const email = newEmail();
    const first = await browser.newPage();
    await donate(first, locale);
    await signUp(first, email, locale);
    await first.close();

    const page = await browser.newPage();
    await donate(page, locale);
    const form = accountForm(page, locale);
    await expect(form.submit).toBeEnabled();
    await form.email.fill(email);
    await form.password.fill(password);
    await form.submit.click();
    const alert = form.part.getByRole("alert");
    await expect(alert).toContainText(t.Donor.errorTaken);
    await expect(form.email).toBeFocused();
    await expect(form.email).toHaveAttribute("aria-invalid", "true");
    await alert.getByRole("link", { name: t.Donor.logIn }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/login`);
    const main = page.getByRole("main");
    await expect(main.getByRole("button", { name: t.Login.submit })).toBeEnabled();
    await main.getByLabel(t.Login.email, { exact: true }).fill(email);
    await main.getByLabel(t.Login.password, { exact: true }).fill(password);
    await main.getByRole("button", { name: t.Login.submit }).click();
    await expect(page).toHaveURL(`/${locale}/my-animals`);
    await expect(page.locator("#donor-donations + ul > li")).toHaveCount(1);
    await page.close();
  });
}
