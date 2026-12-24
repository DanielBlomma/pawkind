import { locales, texts } from "../b12t";
import { fillSteps } from "../b12t-flow";
import { test } from "../consoleErrors";
import { expectNoSpell, expectSpell } from "./spell";

/** B-124 criterion 1: step 2 of a new campaign. The API keeps the page language as the text language. */
for (const locale of locales) {
  test(`${locale}: age and care need have the spell check in ${locale}; name and target do not change`, async ({ page }) => {
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    await fillSteps(page, locale);
    await expectSpell(main.getByLabel(t.ageLabel, { exact: true }), locale);
    await expectSpell(main.getByLabel(t.careNeedLabel, { exact: true }), locale);
    await expectNoSpell(main.getByLabel(t.animalNameLabel, { exact: true }));
    await expectNoSpell(main.getByLabel(t.targetLabel, { exact: true }));
  });
}
