import { expect } from "@playwright/test";

import { locales, texts } from "../b12t";
import { fillSteps } from "../b12t-flow";
import { openDraft } from "../b13t";
import { milo } from "../b14u";
import { test } from "../consoleErrors";
import { expectNoAxeIssue } from "./axe";

/** B-124 criterion 3: axe finds no issue on the pages of the changed fields, also with the errors shown. */
for (const locale of locales) {
  test(`${locale}: axe on step 2, the draft editor and the update page`, async ({ page }) => {
    const [t, u] = [texts[locale].NewCampaign, texts[locale].Update];
    const main = page.getByRole("main");
    await fillSteps(page, locale);
    await expectNoAxeIssue(page, "step 2");
    await main.getByLabel(t.careNeedLabel, { exact: true }).fill("");
    await main.getByRole("button", { name: t.continue }).click();
    await expect(main.getByRole("link", { name: t.errors.careNeedRequired })).toBeVisible();
    await expectNoAxeIssue(page, "step 2 with an error");
    await openDraft(page, locale);
    await expectNoAxeIssue(page, "draft editor");
    await page.goto(`/${locale}${milo.update}`);
    await expect(main.getByLabel(u.textLabel, { exact: true })).toBeEnabled();
    await expectNoAxeIssue(page, "update");
  });
}
