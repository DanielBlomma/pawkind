import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { reportCampaign } from "../../b26/db/campaigns";
import { decision, logInModerator } from "../../b26/moderator";
import { events } from "../records";
import { campaigns } from "../setup";
import { snap } from "../shots";
import { historyOf } from "../steps";

const t = texts.en.Moderation;
const { approve: ok, reject: no } = t.actions.campaign;
const why = "The photo is from a stock site.";
const made = campaigns("in_review", "published");

/** B-26 criterion 2: each campaign decision makes one AuditEvent; the audit history shows it. */
test("k2: each campaign decision makes one AuditEvent", async ({ page, request }) => {
  const [review, live] = made;
  const { email } = await logInModerator(page);
  const one = { target_type: "campaign", moderator: email, by_member: false, own_tenant: true };
  await decision(page, review.name).approve.click();
  await expect(decision(page, review.name).item).toHaveCount(0);
  expect(events("campaign", review.slug)).toEqual([{ ...one, action: "campaign.approve", reason: null }]);
  expect(await historyOf(page, "campaign", review.slug)).toEqual([[email, ok, t.noReason]]);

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
  expect(await historyOf(page, "campaign", live.slug)).toEqual([[email, no, why], [email, ok, t.noReason]]);
  await snap(page, "k2");
});
