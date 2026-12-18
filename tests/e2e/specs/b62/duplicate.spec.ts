import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, logIn, openLogin, texts } from "../b19/login";
import { axeInEachTheme } from "./axe";
import { newShelter, signUpWith, signupForm } from "./signup";

/** B-62 criterion 2: a second sign-up with the same email gives an alert, and makes no second account. */
for (const locale of locales) {
  test(`${locale}: a second sign-up with the same email gives the alert and no second account`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const first = newShelter();
    await signUpWith(page, first, locale);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await main.getByRole("button", { name: t.Shelter.logOut }).click();

    const second = { ...newShelter(), email: first.email.toUpperCase() };
    await signUpWith(page, second, locale);
    // role=alert: a screen reader says the text when it shows.
    await expect(main.getByRole("alert")).toHaveText(t.Signup.errorTaken);
    const form = signupForm(page, locale);
    await expect(form.email).toBeFocused();
    await expect(form.email).toHaveAttribute("aria-invalid", "true");
    await expect(page).toHaveURL(`/${locale}/shelters/signup`);
    await axeInEachTheme(page);

    // No second account: the password of the second sign-up does not log in, and the first one opens the first shelter.
    const login = await openLogin(page, locale);
    await login.email.fill(first.email);
    await login.password.fill(second.password);
    await login.submit.click();
    await expect(main.getByRole("alert")).toHaveText(t.Login.errorWrong);
    await logIn(page, first, locale);
    await expect(main.getByText(first.name, { exact: true })).toBeVisible();
    await expect(main.getByText(second.name)).toHaveCount(0);
  });
}
