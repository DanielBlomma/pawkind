import { expect } from "@playwright/test";

import { expectLang, expectNoLang, namesOn, views } from "../names";
import { mapPicture } from "../picture";
import { openMapCard } from "../steps";
import { test } from "../test";

// B-211, criterion 2: a name in the other language than the page has the lang of its original text in the map list.
for (const { locale, width } of views) {
  test(`/${locale} at ${width}: only the name in the other language has a lang in the map list`, async ({ page, member, malay }) => {
    const { other, lang, own, translated } = namesOn(locale, member, malay);
    await page.setViewportSize({ width, height: 900 });
    const names = await openMapCard(page, locale, member.shelter);
    await expect(names).toHaveCount(3);
    await expectLang(names, other, lang);
    for (const name of [translated, own]) await expectNoLang(names, name, locale);
    await expect(page.locator("#map [lang]")).toHaveText([other]);
    if (locale === "ms") await mapPicture(page, "k2");
  });
}
