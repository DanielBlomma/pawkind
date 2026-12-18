import { expect } from "@playwright/test";

import { seriousAxeTargets } from "../axeSteps";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { makeMember } from "./accounts";
import { locales, openLogin, texts } from "./login";

/** B-19: a wrong login gives a clear error that a screen reader announces. axe finds no serious issue with the error. */
for (const mode of settingModes) {
  for (const locale of locales) {
    test(`${locale}, ${mode.name}: a wrong password gives the alert, an empty password field and no login`, async ({ page }) => {
      const t = texts[locale].Login;
      const account = makeMember("island-animal-rescue");
      await saveSettings(page, mode.storage);
      const form = await openLogin(page, locale);
      await form.email.fill(account.email);
      await form.password.fill(`${account.password}x`);
      await form.submit.click();
      // role=alert: a screen reader says the text when it shows.
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.errorWrong);
      await expect(form.password).toHaveValue("");
      await expect(form.password).toBeFocused();
      await expect(form.password).toHaveAttribute("aria-invalid", "true");
      await expect(page).toHaveURL(`/${locale}/shelters/login`);
      expect(await seriousAxeTargets(page)).toEqual([]);

      // An unknown email gives the same text, so nobody learns which emails exist.
      await form.email.fill(`x${account.email}`);
      await form.password.fill(account.password);
      await form.submit.click();
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(t.errorWrong);
      await page.goto(`/${locale}/shelters`);
      await expect(page.getByRole("main").getByRole("link", { name: texts[locale].ShelterStart.logIn })).toBeVisible();
    });
  }
}
