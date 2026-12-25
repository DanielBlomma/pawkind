import { expect, test } from "@playwright/test";

import { cardOf, kitOf } from "../b139t/kit";
import { shot } from "../b139t/shots";
import { cases } from "./cases";
import { expectNoImages } from "./expectNoImages";

const live = "milo-vaccines";
const notPublished = ["tompok-skin-treatment", "gebu-dental-care"];

/** B-143 criterion 3, demo shelter: a Draft and a campaign in review have no image and no download, also in the API. */
for (const { locale, width } of cases) {
  test(`${locale} ${width}: a Draft and a campaign in review have no images`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`/${locale}/shelters/demo`);
    await kitOf(page, `card-${live}`).locator("summary").click();
    // The control: the published campaign has the two images.
    await expect(cardOf(page, `card-${live}`).locator(".share-image img")).toHaveCount(2);
    for (const id of notPublished) {
      await expectNoImages(cardOf(page, `card-${id}`), locale);
      expect((await page.request.get(`/api/campaigns/${id}`)).status()).toBe(404);
    }
    const cards = [...notPublished, live].map((id) => cardOf(page, `card-${id}`));
    if (locale === "en" && width === 390) await shot(page, "k3", ...cards);
  });
}
