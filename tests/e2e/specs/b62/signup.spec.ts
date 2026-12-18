import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { saveSettings, settingModes } from "../pages";
import { axeInEachTheme } from "./axe";
import { newShelter, signupForm, submitSignup } from "./signup";

/** B-62 criterion 1: a new shelter signs up from "For shelters" and sees its own empty dashboard, Waiting for review. */
for (const mode of settingModes) {
  for (const locale of locales) {
    test(`${locale}, ${mode.name}: a new shelter signs up and sees its empty dashboard with Waiting for review`, async ({ page }) => {
      const t = texts[locale];
      const main = page.getByRole("main");
      const shelter = newShelter();
      await saveSettings(page, mode.storage);
      await page.goto(`/${locale}/shelters`);
      await main.getByRole("link", { name: t.ShelterStart.signUp }).click();
      await expect(page).toHaveURL(`/${locale}/shelters/signup`);
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Signup.title);
      const form = signupForm(page, locale);
      await expect(form.submit).toBeEnabled();
      // Only three fields, and no CAPTCHA.
      await expect(main.locator("input, select, textarea, iframe, canvas, img")).toHaveCount(3);
      await submitSignup(form, shelter);

      await expect(page).toHaveURL(`/${locale}/shelters`);
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Shelter.title);
      await expect(main.getByText(shelter.name, { exact: true })).toBeVisible();
      await expect(main.getByText(t.Shelter.loggedInAs.replace("{email}", shelter.email))).toBeVisible();
      const status = main.getByRole("status").filter({ hasText: t.Shelter.waiting });
      await expect(status).toContainText(t.Shelter.waitingText);
      // The empty dashboard: no campaign card.
      await expect(main.locator(".browse-list > li")).toHaveCount(0);
      await axeInEachTheme(page);
    });
  }
}
