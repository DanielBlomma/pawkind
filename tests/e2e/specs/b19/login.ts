import { expect, type Page } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };
import type { Account } from "./accounts";

export const texts = { en, ms };
export const locales = ["en", "ms"] as const;
export type Loc = (typeof locales)[number];

/** The email field, the password field and the button of the login page. */
export function loginForm(page: Page, locale: Loc = "en") {
  const t = texts[locale].Login;
  const main = page.getByRole("main");
  return {
    email: main.getByLabel(t.email, { exact: true }),
    password: main.getByLabel(t.password, { exact: true }),
    submit: main.getByRole("button", { name: t.submit }),
  };
}

/** Opens the login page and waits for the hydration: before it, the fields are disabled (#2413). */
export async function openLogin(page: Page, locale: Loc = "en") {
  await page.goto(`/${locale}/shelters/login`);
  const form = loginForm(page, locale);
  await expect(form.submit).toBeEnabled();
  return form;
}

/** Logs in with the form and waits for the dashboard of the own shelter. */
export async function logIn(page: Page, account: Account, locale: Loc = "en") {
  const form = await openLogin(page, locale);
  await form.email.fill(account.email);
  await form.password.fill(account.password);
  await form.submit.click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
}
