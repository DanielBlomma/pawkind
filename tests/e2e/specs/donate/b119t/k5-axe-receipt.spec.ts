import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { accountForm, signUp } from "../b119/account";
import { donate, newEmail, texts } from "../b119/donor";
import { noAxeIssue } from "./axe";
import { shot } from "./shot";

// B-119 K5: each state of the account part of the receipt, en and ms, 1280 and 390, each theme.
for (const width of [1280, 390]) {
  for (const locale of ["en", "ms"] as const) {
    test(`${locale} ${width}: the account part of the receipt has no critical or serious axe issue`, async ({ page }) => {
      const t = texts[locale].Donor;
      await page.setViewportSize({ width, height: 900 });
      await donate(page, locale);
      const form = accountForm(page, locale);
      await expect(form.submit).toBeEnabled();
      await noAxeIssue(page, "the form");
      if (locale === "en") await form.part.scrollIntoViewIfNeeded();
      if (locale === "en") await shot(page, `k5-${width}`);
      await form.submit.click();
      await expect(form.part.getByRole("alert")).toHaveText(t.errorEmpty);
      await noAxeIssue(page, "the alert");
      await signUp(page, newEmail(), locale);
      await noAxeIssue(page, "after the sign-up");
      await donate(page, locale);
      await expect(form.part).toContainText(t.loggedIn);
      await noAxeIssue(page, "the receipt of a logged-in donor");
    });
  }
}
