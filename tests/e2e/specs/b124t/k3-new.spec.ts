import { expect } from "@playwright/test";

import { locales, texts } from "../b12t";
import { fillSteps } from "../b12t-flow";
import { pictures } from "../b22t/picture";
import { test } from "../consoleErrors";
import { before, expectFields } from "./fields";
import { typeOver } from "./limits";
import { publishAtMax } from "./publish";
import { leaveSaved } from "../b180/saved";

/**
 * B-124 criterion 3: step 2 and the draft editor keep their fields and limits. Text at the maximum length goes through
 * the whole flow: step 3, the saved draft, edit, Send to the moderator.
 */
for (const locale of locales) {
  test(`${locale}: new campaign at the maximum lengths, to Published`, async ({ page }) => {
    const t = texts[locale].NewCampaign;
    const main = page.getByRole("main");
    const label = (name: string) => main.getByLabel(name, { exact: true });
    await fillSteps(page, locale);
    await expectFields(page, before.facts);
    const name = await typeOver(label(t.animalNameLabel), 100, "N");
    const age = await typeOver(label(t.ageLabel), 50, "A");
    const care = await typeOver(label(t.careNeedLabel), 300, "C");
    if (locale === "en") await pictures(page, "k3");
    await main.getByRole("button", { name: t.continue }).click();
    for (const fact of [name, age, care]) await expect(main.getByRole("article")).toContainText(fact);
    await leaveSaved(page, locale);
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await publishAtMax(page, locale, care);
  });
}
