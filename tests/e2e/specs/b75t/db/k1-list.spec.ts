import { expect } from "@playwright/test";

import { locales } from "../../b75/shelter";
import { mapParts } from "../../b75map/map";
import { test } from "../../consoleErrors";
import { getJson, type Card, type Summary } from "../api";
import { pictures } from "../proof";
import { expectCounts, expectRow } from "../rows";

// B-75 criterion 1: each approved shelter of the API is a row with its place and its open campaigns, and each place
// on the map is one dot. The hero, the heading, the map name and the rows count the same list.
for (const locale of locales) {
  test(`/${locale}: each approved shelter is a row, each map place a dot, and the counts agree`, async ({ page, request }) => {
    await page.goto(`/${locale}`, { waitUntil: "networkidle" });
    const shelters = await getJson<Summary[]>(request, "/shelter-pages");
    const cards = await getJson<Card[]>(request, "/campaigns");
    const { map, rows, dots } = mapParts(page);
    await expect(rows).toHaveCount(shelters.length);
    const dotNames = new Map<string, string[]>();
    for (const s of shelters) {
      const open = cards.filter((card) => card.shelter.id === s.id).length;
      expect(s.campaigns, s.id).toBe(open);
      const name = await expectRow(map, locale, s, open);
      if (name) dotNames.set(name, [...(dotNames.get(name) ?? []), `${s.name}, ${name}`]);
    }
    await expect(dots).toHaveCount(dotNames.size);
    for (const [name, labels] of dotNames) expect(labels).toContain(await dots.filter({ hasText: name }).getAttribute("aria-label"));
    await expectCounts(page, locale, shelters.length, dotNames.size);
    if (locale === "en") await pictures(page, "k1", map);
  });
}
