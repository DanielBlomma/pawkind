import { expect } from "@playwright/test";

import { locales, texts } from "../b75/shelter";
import { mapParts, seed } from "../b75map/map";
import { test } from "../consoleErrors";
import { getJson, type Card } from "./api";
import { expectEntries } from "./card";

// B-75 criterion 1: a row and a dot select a shelter, and the Now showing card shows the public campaigns of exactly
// that shelter, with the amounts of the API, and the link to its page.
for (const locale of locales) {
  test(`/${locale}: the Now showing card has the campaigns of the selected shelter`, async ({ page, request }) => {
    const t = texts[locale];
    const cards = await getJson<Card[]>(request, "/campaigns");
    await page.goto(`/${locale}`, { waitUntil: "networkidle" });
    const { map, row, dots } = mapParts(page);
    const box = map.locator(".map-card");
    for (const [i, s] of seed.entries()) {
      if (i % 2) await row(s.id).click();
      else await dots.nth(i).click();
      await expect(map.locator(".map-card-name")).toHaveText(s.name);
      await expectEntries(box, locale, cards.filter((c) => c.shelter.id === s.id));
      await expect(box.getByRole("link", { name: t.DiscoverMap.visit })).toHaveAttribute("href", `/${locale}/shelter/${s.id}`);
    }
  });
}
