import { expect } from "@playwright/test";

import { setPlace, shelterIn } from "../../b75/db/place";
import { mapParts } from "../../b75map/map";
import { test } from "../../consoleErrors";
import { getJson, type Summary } from "../api";
import { pictures } from "../proof";
import { expectCounts, expectRow } from "../rows";

// B-75 criterion 1: a shelter in Sabah and a shelter with no place are rows with no dot. The test changes places in
// the database, so it removes them again.
test("a shelter in Sabah and a shelter with no place are only in the list", async ({ page, request }) => {
  const added = [await shelterIn(request, "sabah"), await shelterIn(request, "")];
  try {
    const shelters = await getJson<Summary[]>(request, "/shelter-pages");
    await page.goto("/en", { waitUntil: "networkidle" });
    const { map, rows, dots, card, row } = mapParts(page);
    await expect(rows).toHaveCount(shelters.length);
    for (const s of shelters.filter(({ id }) => added.some((a) => a.id === id))) await expectRow(map, "en", s, 0);
    await expect(row(added[0].id).locator(".map-row-place")).toHaveText("Sabah · 5.98°N 116.07°E");
    await expect(dots).toHaveCount(4);
    await expect(dots.filter({ hasText: "Sabah" })).toHaveCount(0);
    await expectCounts(page, "en", shelters.length, 4);
    await row(added[0].id).click();
    await expect(card).toHaveText(added[0].name);
    await expect(map.locator(".map-card-label")).toHaveText("Now showing · Sabah");
    await expect(dots.and(page.locator(".map-dot--on"))).toHaveCount(0);
    await row(added[0].id).click();
    await pictures(page, "k1-sabah", map);
  } finally {
    for (const { id } of added) setPlace(id, "");
  }
});
