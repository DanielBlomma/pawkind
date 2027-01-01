import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { editor } from "../b180/editor";
import { saveStatus } from "../b180/saved";
import { test } from "../consoleErrors";
import { expectNotSaved, failFirstSave } from "./flow";
import { expectStep3 } from "./screen";
import { typed } from "./words";

for (const locale of locales) {
  const { title, story, need } = typed[locale];

  test(`${locale}: the page in the other language keeps the story, also after a reload`, async ({ page }) => {
    const { t } = await failFirstSave(page, locale);
    const other = locale === "en" ? "ms" : "en";
    await page.getByRole("banner").getByRole("link", { name: t.Languages[other] }).click();
    await expect(page).toHaveURL(new RegExp(`/${other}/shelters/drafts/`));
    await expectStep3(page, other, story);
    await page.reload();
    await expectStep3(page, other, story);
    await expect(editor(page, other).field("story")).toHaveAttribute("lang", locale);
    await expectNotSaved(page, other);
  });

  test(`${locale}: an empty story stays empty after a reload, and the other texts stay`, async ({ page }) => {
    const { t, field } = await failFirstSave(page, locale);
    await field("story").fill("");
    await page.reload();
    await expect(field("title")).toHaveValue(title);
    await expect(field("need")).toHaveValue(need);
    await expect(field("story")).toHaveValue("");
    await expect(saveStatus(page)).toHaveText(t.DraftEditor.saveStatus.invalid.replace("{max, number}", "1,000"));
  });
}
