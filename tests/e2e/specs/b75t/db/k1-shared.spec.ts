import { expect } from "@playwright/test";

import { setPlace, shelterIn } from "../../b75/db/place";
import { mapParts } from "../../b75map/map";
import { test } from "../../consoleErrors";

// B-75 criterion 1: two shelters in Kuala Lumpur share one dot. Each row selects its own shelter, the dot keeps the
// highlight, and the dot selects the shelter of its name. The test removes the place again.
test("two shelters of one place: each row selects its shelter, and the one dot selects the shelter of its name", async ({ page, request }) => {
  const added = await shelterIn(request, "kuala-lumpur");
  try {
    await page.goto("/en", { waitUntil: "networkidle" });
    const { dots, card, row } = mapParts(page);
    const kl = dots.filter({ hasText: "Kuala Lumpur" });
    await expect(kl).toHaveCount(1);
    for (const [id, name] of [[added.id, added.name], ["paws-haven-kl", "Paws Haven KL"]]) {
      await row(id).click();
      await expect(card).toHaveText(name);
      await expect(row(id)).toHaveAttribute("aria-pressed", "true");
      await expect(kl).toHaveClass(/map-dot--on/);
      await expect(dots.and(page.locator(".map-dot--on"))).toHaveCount(1);
    }
    await row(added.id).click();
    await kl.click();
    const named = (await kl.getAttribute("aria-label"))?.replace(/, Kuala Lumpur$/, "");
    expect([added.name, "Paws Haven KL"]).toContain(named);
    await expect(card).toHaveText(named ?? "");
    await expect(kl).toHaveAttribute("aria-pressed", "true");
  } finally {
    setPlace(added.id, "");
  }
});
