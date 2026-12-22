import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { logInDonor } from "../b119/account";
import { emptyAccount, texts } from "../b119/donor";
import { donorWithAnimals } from "./animals";
import { noAxeIssue } from "./axe";

// B-119 K5: each state of My animals (no login, empty, with data), en and ms, 1280 and 390, each theme.
for (const width of [1280, 390]) {
  for (const locale of ["en", "ms"] as const) {
    test(`${locale} ${width}: My animals has no critical or serious axe issue`, async ({ page }) => {
      const t = texts[locale].Donor;
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/my-animals`);
      await expect(page.getByRole("main")).toContainText(t.loginNeeded);
      await noAxeIssue(page, "no login");
      await logInDonor(page, await emptyAccount(), locale);
      await expect(page.getByRole("main")).toContainText(t.empty);
      await noAxeIssue(page, "empty");
      await page.getByRole("button", { name: texts[locale].Shelter.logOut }).click();
      await expect(page).toHaveURL(`/${locale}`);
      await donorWithAnimals(page, locale);
      await page.goto(`/${locale}/my-animals`);
      await expect(page.locator("#donor-animals + ul > li")).toHaveCount(3);
      await noAxeIssue(page, "with data");
    });
  }
}
