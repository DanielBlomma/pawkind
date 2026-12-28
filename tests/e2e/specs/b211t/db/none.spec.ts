import { expect } from "@playwright/test";

import { main } from "../../b195t/list";
import { expectNoLang, milo, namesOn, views } from "../names";
import { mapPicture, picture } from "../picture";
import { openDashboard, openMapCard, selectOnMap } from "../steps";
import { test } from "../test";

// B-211, criterion 3: a demo campaign and a translated campaign have no lang. This was true before the change.
for (const { locale, width } of views) {
  test.describe(`/${locale} at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("a demo campaign and a translated campaign have no lang on the sponsor dashboard", async ({ page, member, malay }) => {
      const { translated } = namesOn(locale, member, malay);
      await openDashboard(page, locale, [milo[locale], translated]);
      const names = main(page).getByRole("heading", { level: 2 });
      for (const name of [milo[locale], translated]) await expectNoLang(names, name, locale);
      await expect(main(page).locator("[lang]")).toHaveCount(0);
      if (locale === "ms") await picture(page, "k3", true);
    });

    test("a demo campaign and a translated campaign have no lang in the map list", async ({ page, member, malay }) => {
      const { translated } = namesOn(locale, member, malay);
      const names = await openMapCard(page, locale, member.shelter);
      await expectNoLang(names, translated, locale);
      if (locale === "ms") await mapPicture(page, "k3-map-translated");
      await selectOnMap(page, "Paws Haven KL");
      await expectNoLang(names, milo[locale], locale);
      await expect(page.locator("#map [lang]")).toHaveCount(0);
      if (locale === "ms") await mapPicture(page, "k3-map-demo");
    });
  });
}
