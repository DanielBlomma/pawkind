import { expect } from "@playwright/test";

import { openEdit } from "../b75/edit";
import { apiPage, locales, texts } from "../b75/shelter";
import { controls } from "./controls";
import { test } from "./db/fixture";
import { expectFields } from "./spell";
import { cases } from "./texts";
import { expectPage } from "./visitor";

const shelter = "paws-haven-kl";

// B-148 criterion 3 and the demo edge case: the demo texts are in English, also on the ms page. A demo change keeps
// its language and stays in this tab: the public page shows the text of before.
for (const locale of locales) {
  test(`k3 demo /${locale}: the English demo texts have the English spell check, and a change stays in the tab`, async ({ page, request, visitor }) => {
    const { about, team } = await apiPage(request, shelter);
    const cards = team.map((person) => ({ ...person, lang: "en" as const }));
    const path = `/${locale}/shelter/${shelter}`;
    await openEdit(page, `${path}?edit=demo`, locale);
    await expectFields(page, locale, { about: about ?? "", lang: "en" }, cards);

    const changed = { about: cases.fail.about.en.about, lang: "en" as const };
    await controls(page, locale).about.fill(changed.about);
    await controls(page, locale).about.blur();
    await expect(page.locator("#edit-about-status")).toHaveText(texts[locale].ShelterEdit.saved);
    await expectFields(page, locale, changed, cards);
    await page.reload();
    await expectFields(page, locale, changed, cards);

    await visitor.goto(path);
    const kind = locale === "en" ? "own" : "original";
    await expectPage(visitor, shelter, about ?? "", team, { kind, source: "en", page: locale });
  });
}
