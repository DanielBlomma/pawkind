import { locales, milo, texts } from "../b14u";
import { test } from "../consoleErrors";
import { expectSpell } from "./spell";

/** B-124 criterion 1: the text of a progress update has the spell check in the page language. */
for (const locale of locales) {
  test(`${locale}: the update text has the spell check in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}${milo.update}`);
    await expectSpell(page.getByRole("main").getByLabel(texts[locale].Update.textLabel, { exact: true }), locale);
  });
}
