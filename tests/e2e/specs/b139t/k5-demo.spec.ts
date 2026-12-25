import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { cardOf, texts } from "./kit";
import { shot } from "./shots";

// B-139 K5 (tester), demo shelter without login: the seed Draft and the seed campaign in review have no Share kit, and
// the published seed campaign milo-vaccines has one (the control). The page has a Share kit only on published cards.
test("k5 demo: a Draft and a campaign in review have no Share kit", async ({ page }) => {
  await page.goto("/en/shelters/demo");
  const t = texts.en;
  const cases = [
    ["tompok-skin-treatment", t.Shelter.status.draft, 0],
    ["gebu-dental-care", t.Shelter.status.inReview, 0],
    ["milo-vaccines", t.Shelter.status.published, 1],
  ] as const;
  for (const [id, status, kits] of cases) {
    const card = cardOf(page, `card-${id}`);
    await expect(card.locator(".shelter-status")).toHaveText(status);
    await expect(card.locator("details")).toHaveCount(kits);
    await expect(card.getByText(t.ShareKit.title)).toHaveCount(kits);
  }
  const published = page.locator("li.shelter-card", { has: page.locator(".shelter-status", { hasText: t.Shelter.status.published }) });
  await expect(page.locator("details.share-kit")).toHaveCount(await published.count());
  await shot(page, "k5", ...cases.map(([id]) => cardOf(page, `card-${id}`)));
});
