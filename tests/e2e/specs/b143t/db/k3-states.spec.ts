import { expect } from "@playwright/test";

import { test } from "../../b139t/db/fixture";
import { cardOf } from "../../b139t/kit";
import { shot } from "../../b139t/shots";
import { locales, texts } from "../../b19/login";
import { call, campaignPath, cookieOf, shelterOf } from "../../b22t/api";
import { fourCampaigns } from "./four";

// B-143 K3 (tester), a logged-in member: a Draft, a campaign in review and a rejected campaign have no Share kit, so no
// image and no button for one. Nobody gets their photo at its public address. The published one is the control. This was
// true before B-143, so the spec also passes without it (#3513).
test("k3 member: a Draft, in review and rejected have no image, and no public photo", async ({ page, request, moderator }) => {
  test.setTimeout(240_000);
  const { live, review, draft, rejected } = await fourCampaigns(page, moderator);
  const cookie = await cookieOf(page.context());
  const shelter = await shelterOf(cookie);
  const cases = [[draft, "draft", 0], [review, "inReview", 0], [rejected, "rejected", 0], [live, "published", 1]] as const;
  for (const locale of locales) {
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/${locale}/shelters`);
      for (const [id, status, kits] of cases) {
        const card = cardOf(page, `own-campaign-${id}`);
        await expect(card.locator(".shelter-status")).toHaveText(texts[locale].Shelter.status[status]);
        await expect(card.locator("details.share-kit")).toHaveCount(kits);
        await expect(card.locator("img, button, .share-image")).toHaveCount(0);
      }
    }
  }
  for (const [id, , kits] of cases) {
    const [photo] = (await call(cookie, campaignPath(shelter, id, "/photos"))).body;
    const answer = await request.get(`/api/campaigns/${id}/photos/${photo.id}`);
    expect(answer.status()).toBe(kits ? 200 : 404);
    expect(answer.headers()["content-type"].startsWith("image/")).toBe(kits === 1);
  }
  await page.goto("/en/shelters");
  await shot(page, "k3", ...cases.map(([id]) => cardOf(page, `own-campaign-${id}`)));
});
