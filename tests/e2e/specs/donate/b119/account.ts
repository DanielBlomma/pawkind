import { expect, type Page } from "@playwright/test";

import { password, texts, type Loc } from "./donor";

/** The account part of the receipt: its fields and its button. */
export function accountForm(page: Page, locale: Loc = "en") {
  const t = texts[locale].Donor;
  const part = page.locator(".donor-account");
  return {
    part,
    email: part.getByLabel(t.email, { exact: true }),
    password: part.getByLabel(t.password, { exact: true }),
    submit: part.getByRole("button", { name: t.submit }),
  };
}

/** Makes an account on the receipt and waits for the result. */
export async function signUp(page: Page, email: string, locale: Loc = "en") {
  const form = accountForm(page, locale);
  await expect(form.submit).toBeEnabled();
  await form.email.fill(email);
  await form.password.fill(password);
  await form.submit.click();
  await expect(form.part.getByRole("status")).toHaveText(texts[locale].Donor.done);
}

/** Logs in with the shelter login, which sends a donor to "My animals". */
export async function logInDonor(page: Page, email: string, locale: Loc = "en") {
  const t = texts[locale].Login;
  await page.goto(`/${locale}/shelters/login`);
  const main = page.getByRole("main");
  await expect(main.getByRole("button", { name: t.submit })).toBeEnabled();
  await main.getByLabel(t.email, { exact: true }).fill(email);
  await main.getByLabel(t.password, { exact: true }).fill(password);
  await main.getByRole("button", { name: t.submit }).click();
  await expect(page).toHaveURL(`/${locale}/my-animals`);
}
