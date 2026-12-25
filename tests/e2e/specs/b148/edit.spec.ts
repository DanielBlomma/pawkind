import { expect } from "@playwright/test";

import { expectNoSpell, expectSpell } from "../b124t/spell";
import { editControls, openEdit } from "../b75/edit";
import { locales, texts } from "../b75/shelter";
import { pictures } from "../b75t/proof";
import { test } from "../consoleErrors";

// B-148 criterion 3: the demo texts are in English, so their spell check is in English on each page. A new card has
// no text yet, so it uses the page language.
for (const locale of locales) {
  test(`/${locale}: the shelter texts in edit mode have the spell check in the language of the text`, async ({ page }) => {
    const edit = await openEdit(page, `/${locale}/shelter/paws-haven-kl?edit=demo`, locale);
    const cards = page.locator("#team").getByRole("textbox", { name: texts[locale].ShelterEdit.text, exact: true });
    const saved = await edit.names.count();
    expect(saved).toBeGreaterThan(0);
    await expectSpell(edit.about, "en");
    await edit.add.click();
    for (let i = 0; i <= saved; i++) {
      const lang = i < saved ? "en" : locale;
      await expectSpell(edit.roles.nth(i), lang);
      await expectSpell(cards.nth(i), lang);
      await expectNoSpell(edit.names.nth(i));
    }
    if (locale === "ms") await pictures(page, "k3");
  });
}
