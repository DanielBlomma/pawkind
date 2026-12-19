import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { checkPage, picture, widths } from "../b19t/steps";
import { axeInEachTheme } from "../b62/axe";
import { newShelter, signUpWith } from "../b62/signup";
import { draftPreview, openPreview } from "./flow";
import { expectIntro } from "./intro";

/** B-64 K1: a new shelter that waits for review sees a preview intro without "approve and publish". */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: the preview intro of a waiting shelter, also after reload and a language change`, async ({ page }) => {
    const other = locale === "en" ? "ms" : "en";
    await page.setViewportSize({ width, height: 900 });
    await signUpWith(page, newShelter(), locale);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(page.getByRole("main").getByRole("status")).toContainText(texts[locale].Shelter.waiting);
    await draftPreview(page, locale);
    await expectIntro(page, locale, true);
    await checkPage(page);
    await axeInEachTheme(page);
    await page.getByRole("banner").getByRole("combobox").selectOption({ index: 0 });
    await picture(page, locale === "en" ? `k1-${width}` : `k1-ms-${width}`);

    await page.reload();
    await openPreview(page, locale);
    await expectIntro(page, locale, true);

    await page.getByRole("banner").getByRole("link", { name: texts[locale].Languages[other] }).click();
    await expect(page).toHaveURL(new RegExp(`^[^?]*/${other}/shelters/drafts/`));
    await openPreview(page, other);
    await expectIntro(page, other, true);
  });
}
