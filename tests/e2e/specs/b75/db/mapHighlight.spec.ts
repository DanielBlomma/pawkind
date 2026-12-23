import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { mapParts } from "../../b75map/map";
import { setPlace, shelterIn } from "./place";

// B-75 criterion 1: the map with two shelters in one place. The test changes a place in the database, so it runs
// one at a time after the other tests, and it removes the place again.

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
