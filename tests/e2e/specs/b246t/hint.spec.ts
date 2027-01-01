import { expect } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { test } from "../sponsors/steps";
import { expectFullHint, group, openForm } from "./hint";
import { picture } from "./picture";
import { views, words } from "./words";

// B-246, criterion 1: the hint of the sponsor form says how the web app splits the amount.
for (const { locale, width } of views) {
  test(`in ${locale} at ${width}, the form shows the full hint about the split`, async ({ page }) => {
    await openForm(page, locale, width);
    await expectFullHint(page, locale);
    await picture(page, locale === "en" ? `k1-${width}` : `k1-${locale}-${width}`, locale);
  });

  test(`in ${locale} at ${width}, the hint stays readable with the error that no campaign is selected`, async ({ page }) => {
    await openForm(page, locale, width);
    await page.getByRole("textbox", { name: words[locale].amount }).fill("100");
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
    await page.getByRole("button", { name: words[locale].next }).click();

    const error = group(page, locale).getByRole("alert");
    await expect(error).toHaveText(words[locale].legend);
    await expectSeen(error);
    await expect(page.getByRole("main").getByRole("alert")).toHaveCount(1); // The amount has no error.
    await expect(page).toHaveURL(`/${locale}/sponsors`);
    await expectFullHint(page, locale);
    await picture(page, `k1-error-${locale}-${width}`, locale);
  });
}
