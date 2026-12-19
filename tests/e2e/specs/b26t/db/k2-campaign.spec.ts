import { expect, type Page } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { dropCampaign, makeCampaign, reportCampaign } from "../../b26/db/campaigns";
import { decision, historyLines, logInModerator } from "../../b26/moderator";
import { events } from "../records";
import { snap } from "../shots";

const t = texts.en.Moderation;
const { approve: approved, reject: rejected } = t.actions.campaign;
const why = "The photo is from a stock site.";
let review: ReturnType<typeof makeCampaign>;
let live: ReturnType<typeof makeCampaign>;
test.beforeAll(() => ((review = makeCampaign("in_review")), (live = makeCampaign("published"))));
test.afterAll(() => [review, live].forEach(({ slug }) => dropCampaign(slug)));

async function lines(page: Page, slug: string) {
  await page.goto(`/en/moderation/campaigns/${slug}`);
  return (await historyLines(page)).map((dd) => dd.slice(1));
}

/** B-26 criterion 2: each decision about a campaign makes one AuditEvent, and the audit history shows it. */
test("k2: each campaign decision makes one AuditEvent with the moderator and the reason", async ({ page, request }) => {
  const { email } = await logInModerator(page);
  const one = { target_type: "campaign", moderator: email, by_member: false, own_tenant: true };
  await decision(page, review.name).approve.click();
  await expect(page.getByRole("status")).toContainText(review.name);
  expect(events("campaign", review.slug)).toEqual([{ ...one, action: "campaign.approve", reason: null }]);
  expect(await lines(page, review.slug)).toEqual([[email, approved, t.noReason]]);

  for (const action of ["approve", "reject"] as const) {
    expect(await reportCampaign(request, live.slug, { reason: "photo_not_own" })).toBe(204);
    await page.goto("/en/moderation");
    const item = decision(page, live.name);
    if (action === "reject") await item.reason.fill(why);
    await item[action].click();
    await expect(item.item).toHaveCount(0);
  }
  expect(events("campaign", live.slug)).toEqual([
    { ...one, action: "campaign.approve", reason: null },
    { ...one, action: "campaign.reject", reason: why },
  ]);
  expect(await lines(page, live.slug)).toEqual([[email, rejected, why], [email, approved, t.noReason]]);
  await snap(page, "k2");
});
