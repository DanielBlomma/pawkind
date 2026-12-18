import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { makeMember } from "../b19/accounts";
import { locales, openLogin, texts } from "../b19/login";
import { sendAgain, sendEmpty } from "./again";
import { checkPage, paste, picture, widths } from "./steps";

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

/** B-19 K4: keyboard and paste only, en and ms, each theme, 1280 and 390 CSS px. */
for (const width of widths) for (const mode of settingModes) for (const locale of locales) {
  test(`${locale}, ${mode.name}, ${width}: empty, wrong, unknown, then a login`, async ({ page }) => {
    const t = texts[locale];
    const { email, password } = makeMember("johor-furry-friends");
    const enter = () => page.keyboard.press("Enter");
    await page.setViewportSize({ width, height: 900 });
    await saveSettings(page, mode.storage);
    const form = await openLogin(page, locale);
    const alert = page.getByRole("main").getByRole("alert");
    await expect(form.email).toHaveAttribute("autocomplete", "username");
    await expect(form.password).toHaveAttribute("autocomplete", "current-password");
    await checkPage(page);

    await sendEmpty(page, form, t.Login.errorEmpty, email);
    await paste(page, `${password}x`);
    await enter();
    await expect(alert).toHaveText(t.Login.errorWrong);
    await expect(form.password).toHaveValue("");
    await expect(form.password).toBeFocused();
    await checkPage(page);
    if (mode.name === "standard") await picture(page, `k4-${locale === "en" ? "" : "ms-"}${width}`);

    await sendAgain(page, `x${email}`, password);
    await expect(form.password).toHaveValue("");
    await expect(alert).toHaveText(t.Login.errorWrong);
    await sendAgain(page, email, password);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(page.getByText(t.Shelter.loggedInAs.replace("{email}", email))).toBeVisible();
  });
}
