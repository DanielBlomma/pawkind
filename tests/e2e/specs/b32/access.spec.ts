import { expect } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { locales, logIn, texts } from "../b19/login";
import { test } from "../consoleErrors";
import { campaign } from "./donor";
import { expectNoAccess, provenancePath } from "./provenance";

// B-32 T3 criterion 3: a donor and a member of another shelter cannot see the history of a campaign.
for (const locale of locales) {
  test(`${locale}: a donor has no link and no access`, async ({ page }) => {
    await page.goto(`/${locale}/campaigns/${campaign}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('a[href*="/provenance/"]')).toHaveCount(0);
    await page.goto(provenancePath(locale, campaign));
    await expectNoAccess(page, locale);
    await expect(page.getByRole("main").getByRole("link", { name: texts[locale].Provenance.logIn })).toBeVisible();
  });

  test(`${locale}: a member of another shelter has no access`, async ({ page }) => {
    await logIn(page, makeMember("paws-haven-kl"), locale); // The campaign is of selangor-stray-care.
    await page.goto(provenancePath(locale, campaign));
    await expectNoAccess(page, locale);
  });
}
