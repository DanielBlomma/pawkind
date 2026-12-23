import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales } from "../pages";
import { differences } from "./compare";
import { reference } from "./discover";
import { looks } from "./looks";
import { oldFontUses } from "./oldFont";

test("Discover has the same look in en and ms", async ({ page }) => {
  expect(await reference(page, "ms")).toEqual(await reference(page, "en"));
});

// The browse part of Discover. The meta line, the percent and the chapter label keep the artifact look of Discover.
for (const locale of locales) {
  test(`/${locale}: each card of the campaign list has the look of Discover`, async ({ page }) => {
    const ref = await reference(page, locale);
    const rows = (await page.evaluate(looks, ".discover-list")).filter((row) => !/card-meta|card-percent|list-chapter/.test(row.name));
    expect(rows.filter((row) => row.kind === "label").length).toBeGreaterThan(3);
    expect(differences(rows, ref)).toEqual([]);
    expect(await page.evaluate(oldFontUses)).toEqual([]);
  });
}
