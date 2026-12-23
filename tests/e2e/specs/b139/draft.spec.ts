import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "./kit";

// K5: a Draft and a campaign in review have no Share kit.
test("a Draft and a campaign in review have no Share kit", async ({ page }) => {
  await page.goto("/en/shelters/demo");
  for (const id of ["tompok-skin-treatment", "gebu-dental-care"]) {
    const item = page.locator("li.shelter-card", { has: page.locator(`#card-${id}`) });
    await expect(item).toBeVisible();
    await expect(item.locator("details, summary")).toHaveCount(0);
    await expect(item.getByText(texts.en.ShareKit.title)).toHaveCount(0);
  }
  await expect(page.locator("details.share-kit")).not.toHaveCount(0);
  // The summary of a published card keeps the open/close marker of a native details element.
  await expect(page.locator("details.share-kit > summary").first()).toHaveCSS("display", "list-item");
});
