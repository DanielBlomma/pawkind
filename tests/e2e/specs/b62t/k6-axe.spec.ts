import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { axeInEachTheme } from "../b62/axe";
import { openSignup } from "../b62/signup";

/** B-62 K6: no critical or serious axe issue in en and ms and in each theme. */
for (const locale of locales) {
  test(`${locale}: axe on For shelters and the sign-up form, also with an error`, async ({ page }) => {
    await page.goto(`/${locale}/shelters`);
    await axeInEachTheme(page);
    const form = await openSignup(page, locale);
    await axeInEachTheme(page);
    await form.submit.click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText(texts[locale].Signup.errorEmpty);
    await axeInEachTheme(page);
  });
}
