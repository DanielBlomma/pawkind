import { expect, test } from "@playwright/test";

import { cardOf, kitOf, texts } from "../b139t/kit";
import { shot } from "../b139t/shots";

/** B-143 criterion 3, demo shelter: a Draft and a campaign in review show no image and no download, and the API has none. */
test("a Draft and a campaign in review have no images", async ({ page }) => {
  await page.goto("/en/shelters/demo");
  await kitOf(page, "card-milo-vaccines").locator("summary").click();
  // The control: the published campaign has the two images.
  await expect(cardOf(page, "card-milo-vaccines").locator(".share-image img")).toHaveCount(2);
  const { image } = texts.en.ShareKit;
  for (const id of ["tompok-skin-treatment", "gebu-dental-care"]) {
    const card = cardOf(page, `card-${id}`);
    await expect(card).toBeVisible();
    await expect(card.locator(".share-image")).toHaveCount(0);
    for (const name of [image.square.download, image.vertical.download]) {
      await expect(card.getByText(name)).toHaveCount(0);
    }
    expect((await page.request.get(`/api/campaigns/${id}`)).status()).toBe(404);
  }
  const cards = ["tompok-skin-treatment", "gebu-dental-care", "milo-vaccines"].map((id) => cardOf(page, `card-${id}`));
  await shot(page, "k3", ...cards);
});
