import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { checkPage, picture, widths } from "../b19t/steps";
import { newShelter, openSignup, signUpWith, submitSignup } from "../b62/signup";
import { review, waitingRows } from "./review";

/** B-62 K2: the same email again: an alert (live region), and no second account. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: same email: alert, one account`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const alert = main.getByRole("alert");
    const first = newShelter();
    await page.setViewportSize({ width, height: 900 });
    await signUpWith(page, first, locale);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await main.getByRole("button", { name: t.Shelter.logOut }).click();
    await expect(main.getByRole("link", { name: t.ShelterStart.signUp })).toBeVisible();

    const second = { ...newShelter(), email: first.email.toUpperCase() };
    const form = await openSignup(page, locale);
    await expect(alert).toHaveCount(0);
    await submitSignup(form, second);
    await expect(alert).toHaveText(t.Signup.errorTaken);
    await expect(form.email).toBeFocused();
    await expect(form.email).toHaveAttribute("aria-invalid", "true");
    await checkPage(page);
    if (locale === "en") await picture(page, `k2-${width}`);
    // Again: a new alert node, so a screen reader says it again.
    const old = await alert.elementHandle();
    await form.submit.click();
    await expect.poll(() => old?.evaluate((el) => el.isConnected)).toBe(false);
    await expect(alert).toHaveText(t.Signup.errorTaken);
    await expect(page).toHaveURL(`/${locale}/shelters/signup`);
    // One account, and no second shelter.
    expect(waitingRows(first.email)).toHaveLength(1);
    expect(review("waiting")).not.toContain(second.name);
  });
}
