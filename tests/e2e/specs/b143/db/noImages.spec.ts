import { expect } from "@playwright/test";

import { test } from "../../b139t/db/fixture";
import { threeCampaigns } from "../../b139t/db/publish";
import { cardOf, kitOf } from "../../b139t/kit";
import { cases } from "../cases";
import { expectNoImages } from "../expectNoImages";

/** B-143 criterion 3, a member: an own Draft and an own campaign in review have no images; the published one has two. */
test("an own Draft and an own campaign in review have no images", async ({ page, moderator }) => {
  test.setTimeout(240_000);
  const { live, review, draft } = await threeCampaigns(page, moderator);
  for (const { locale, width } of cases) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(`/${locale}/shelters`);
    await kitOf(page, `own-campaign-${live}`).locator("summary").click();
    await expect(cardOf(page, `own-campaign-${live}`).locator(".share-image img")).toHaveCount(2);
    for (const id of [review, draft]) await expectNoImages(cardOf(page, `own-campaign-${id}`), locale);
  }
});
