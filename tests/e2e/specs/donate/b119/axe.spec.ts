import { expect, type Page } from "@playwright/test";

import { seriousAxeTargets } from "../../axeSteps";
import { test } from "../../consoleErrors";
import { setTheme, themes } from "../../themes";
import { accountForm, signUp } from "./account";
import { donate, newEmail, texts } from "./donor";

/** No critical or serious axe issue in each theme, and no horizontal scroll. */
async function check(page: Page, name: string) {
  for (const theme of themes) {
    await setTheme(page, theme);
    expect(await seriousAxeTargets(page), `${name}, theme ${theme}`).toEqual([]);
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(wide, `${name}: horizontal scroll`).toBe(false);
}

for (const width of [1280, 390]) {
  for (const locale of ["en", "ms"] as const) {
    test(`${locale} ${width}: the receipt account part and My animals have no critical or serious axe issue`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/my-animals`);
      await expect(page.getByRole("main")).toContainText(texts[locale].Donor.loginNeeded);
      await check(page, "My animals without login");

      await donate(page, locale);
      const form = accountForm(page, locale);
      await expect(form.submit).toBeEnabled();
      await check(page, "receipt with the account form");
      await form.submit.click();
      await expect(form.part.getByRole("alert")).toHaveText(texts[locale].Donor.errorEmpty);
      await check(page, "receipt with an alert");
      await signUp(page, newEmail(), locale);
      await check(page, "receipt after the sign-up");

      await page.goto(`/${locale}/my-animals`);
      await expect(page.locator("#donor-donations + ul > li")).toHaveCount(1);
      await check(page, "My animals with data");
    });
  }
}
