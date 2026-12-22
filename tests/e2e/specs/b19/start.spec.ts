import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, loginForm, texts } from "./login";

/** B-19 and B-62: "For shelters" without login shows Sign up, Log in and Try the demo shelter (#2595). */
for (const locale of locales) {
  const t = texts[locale];

  test(`${locale}: For shelters shows Sign up, Log in and Try the demo shelter, and the demo opens without login`, async ({ page }) => {
    const main = page.getByRole("main");
    await page.goto(`/${locale}`);
    await page.getByRole("navigation", { name: t.Header.mainNav }).getByRole("link", { name: t.Nav.shelters }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Nav.shelters);
    await expect(main.getByRole("link")).toHaveText([t.ShelterStart.signUp, t.ShelterStart.logIn, t.ShelterStart.tryDemo, t.ShelterStart.tryModerator]);

    await main.getByRole("link", { name: t.ShelterStart.tryDemo }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Shelter.title);
    await expect(main.getByText(t.Shelter.noLogin)).toBeVisible();

    await page.goto(`/${locale}/shelters`);
    await main.getByRole("link", { name: t.ShelterStart.logIn }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/login`);
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Login.title);
    const form = loginForm(page, locale);
    await expect(form.submit).toBeEnabled();
    // Only two fields, and no CAPTCHA or puzzle: no other input, frame, canvas or picture.
    await expect(main.locator("input, select, textarea, iframe, canvas, img")).toHaveCount(2);
  });
}
