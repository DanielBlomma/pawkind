import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { saveSettings } from "../../pages";
import { mapParts } from "../../b75map/map";
import { setPlace, shelterIn } from "./place";

// B-75 criterion 1: the map with more shelters than the seed. These tests change the places in the database, so
// they run one at a time after the other tests, and each test removes its place again.

test("the dot of a place stays highlighted when the row of its second shelter is selected", async ({ page, request }) => {
  const added = await shelterIn(request, "kuala-lumpur");
  try {
    await page.goto("/en", { waitUntil: "networkidle" });
    const { map, dots, card } = mapParts(page);
    const dot = dots.filter({ hasText: "Kuala Lumpur" });
    const label = await dot.getAttribute("aria-label");
    const second = label?.startsWith(`${added.name},`) ? "Paws Haven KL" : added.name;
    await map.locator(".map-row", { hasText: second }).click();
    await expect(card).toHaveText(second);
    await expect(dot).toHaveClass(/map-dot--on/);
    await expect(dot).toHaveAttribute("aria-pressed", "false");
    await expect(dots.and(page.locator(".map-dot--on"))).toHaveCount(1);
  } finally {
    setPlace(added.id, "");
  }
});

for (const locale of ["en", "ms"]) {
  test(`/${locale} at 320 CSS px with Larger text: a Negeri Sembilan label gives no horizontal scroll`, async ({
    page,
    request,
  }) => {
    const added = await shelterIn(request, "negeri-sembilan");
    try {
      await saveSettings(page, { "pawkind-text-size": "large" });
      await page.setViewportSize({ width: 320, height: 800 });
      await page.goto(`/${locale}`, { waitUntil: "networkidle" });
      await expect(mapParts(page).dots.filter({ hasText: "Negeri Sembilan" })).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    } finally {
      setPlace(added.id, "");
    }
  });
}
