import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { newShelter, openSignup } from "../b62/signup";
import { waitingRows } from "./review";

/** B-62 K2: empty fields, an email without @ and a short password: one alert, focus on the field. */
for (const locale of locales) {
  test(`${locale}: empty, no @ and 11 characters give an alert and no account`, async ({ page }) => {
    const t = texts[locale].Signup;
    const form = await openSignup(page, locale);
    const alert = page.getByRole("main").getByRole("alert");
    const s = newShelter();
    const cases = [
      [["", "", ""], "errorEmpty", form.name],
      [["   ", s.email, s.password], "errorEmpty", form.name],
      [[s.name, "", s.password], "errorEmpty", form.email],
      [[s.name, s.email, ""], "errorEmpty", form.password],
      [[s.name, "no-at.example.org", s.password], "errorEmail", form.email],
      [[s.name, s.email, "eleven char"], "errorShort", form.password],
    ] as const;
    for (const [[name, email, password], error, field] of cases) {
      await form.name.fill(name);
      await form.email.fill(email);
      await form.password.fill(password);
      await form.submit.click();
      await expect(alert).toHaveText(t[error]);
      await expect(field).toBeFocused();
      await expect(field).toHaveAttribute("aria-invalid", "true");
    }
    await expect(page).toHaveURL(`/${locale}/shelters/signup`);
    expect(waitingRows(s.email)).toEqual([]);
  });
}
