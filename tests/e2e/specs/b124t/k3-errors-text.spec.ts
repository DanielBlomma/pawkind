import { expect } from "@playwright/test";

import { locales, texts } from "../b12t";
import { openDraft } from "../b13t";
import { milo } from "../b14u";
import { test } from "../consoleErrors";
import { expectSummary } from "./summary";

/** B-124 criterion 3: the error cases of the draft editor and of the update do not change. */
for (const locale of locales) {
  test(`${locale}: empty draft parts and an empty update give the error summary`, async ({ page }) => {
    const [d, u] = [texts[locale].DraftEditor, texts[locale].Update];
    const main = page.getByRole("main");
    await openDraft(page, locale);
    for (const part of ["title", "story", "need"] as const) await main.getByLabel(d.parts[part], { exact: true }).fill(" ");
    await main.getByRole("button", { name: d.preview }).click();
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(d.editTitle);
    await expectSummary(page, [d.errors.required.title, d.errors.required.story, d.errors.required.need]);

    await page.goto(`/${locale}${milo.update}`);
    await main.getByLabel(u.textLabel, { exact: true }).fill("");
    await main.getByRole("button", { name: u.preview }).click();
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(u.title);
    await expectSummary(page, [u.textRequired]);
  });
}
