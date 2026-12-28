import { expect } from "@playwright/test";

import { main } from "../../b195t/list";
import { expectLang, expectNoLang, milo, namesOn, views } from "../names";
import { pictureOf } from "../picture";
import { openDashboard } from "../steps";
import { test } from "../test";

// B-211, criterion 1: a name in the other language than the page has the lang of its original text, also after a reload.
for (const { locale, width } of views) {
  test(`/${locale} at ${width}: only the name in the other language has a lang on the sponsor dashboard`, async ({ page, member, malay }) => {
    const { other, lang, own, translated } = namesOn(locale, member, malay);
    await page.setViewportSize({ width, height: 900 });
    await openDashboard(page, locale, [other, milo[locale], translated, own]);
    const check = async () => {
      const names = main(page).getByRole("heading", { level: 2 });
      await expect(names).toHaveCount(4);
      await expectLang(names, other, lang);
      for (const name of [milo[locale], translated, own]) await expectNoLang(names, name, locale);
      await expect(main(page).locator("[lang]")).toHaveText([other]);
    };
    await check();
    await page.reload();
    await check();
    if (locale === "ms") await pictureOf(page, main(page).getByRole("heading", { name: other }), "k1");
  });
}
