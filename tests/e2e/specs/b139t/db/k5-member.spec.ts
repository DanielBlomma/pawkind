import { expect } from "@playwright/test";

import { cardOf, kitOf, texts } from "../kit";
import { test } from "./fixture";
import { threeCampaigns } from "./publish";

const t = texts.en.Shelter.status;

// B-139 K5 (tester), a logged-in member: on the own dashboard, a Draft and a campaign in review have no Share kit. The
// published campaign of the same shelter has one (the control).
test("k5 member: an own Draft and an own campaign in review have no Share kit", async ({ page, shelter, moderator }) => {
  test.setTimeout(180_000);
  const { live, review, draft } = await threeCampaigns(page, moderator);
  await page.goto("/en/shelters");
  await expect(page.getByRole("main")).toContainText(shelter.name);
  const cases = [
    [draft, t.draft, 0],
    [review, t.inReview, 0],
    [live, t.published, 1],
  ] as const;
  for (const [id, status, kits] of cases) {
    const card = cardOf(page, `own-campaign-${id}`);
    await expect(card.locator(".shelter-status")).toHaveText(status);
    await expect(card.locator("details.share-kit")).toHaveCount(kits);
    await expect(card.getByText(texts.en.ShareKit.title)).toHaveCount(kits);
  }
  await expect(kitOf(page, `own-campaign-${live}`).locator("summary")).toHaveText(texts.en.ShareKit.title);
});
