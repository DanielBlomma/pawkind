import { expect } from "@playwright/test";

import { cardOf } from "../b139t/kit";
import { locales, texts } from "../b19/login";
import { test } from "../consoleErrors";

const cases = [["tompok-skin-treatment", "draft", 0], ["gebu-dental-care", "inReview", 0], ["milo-vaccines", "published", 1]] as const;

// B-143 K3 (tester), demo shelter: the seed Draft and the seed campaign in review have no Share kit, so no image and no
// button for one. The published one is the control. This was true before B-143 (#3513).
for (const locale of locales) {
  for (const width of [1280, 390]) {
    test(`k3 demo /${locale} ${width}: a Draft and a campaign in review have no image`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/${locale}/shelters/demo`);
      for (const [id, status, kits] of cases) {
        const card = cardOf(page, `card-${id}`);
        await expect(card.locator(".shelter-status")).toHaveText(texts[locale].Shelter.status[status]);
        await expect(card.locator("details.share-kit")).toHaveCount(kits);
        await expect(card.locator("button, .share-image")).toHaveCount(0);
      }
    });
  }
}
