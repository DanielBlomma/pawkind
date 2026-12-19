import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { api, reportCampaign } from "../../b26/db/campaigns";
import { openReport } from "../../b26/report";
import { fault, sessionOf, state } from "../records";
import { campaigns } from "../setup";
import { snap } from "../shots";

const { Report: r, Moderation: m } = texts.en;
const made = campaigns("published");

/** B-26 criterion 3, error cases: an API error, then a report on a campaign that the moderator rejected meanwhile. */
test("k3: a failed report and a report on a rejected campaign show the error", async ({ page, request }) => {
  const [campaign] = made;
  await page.goto(`/en/campaigns/${campaign.slug}`);
  const form = await openReport(page);
  await form.reason(m.reasons.wrong_facts).check();
  fault("report", campaign.slug, true);
  await form.send.click();
  await expect(form.box.getByRole("alert")).toHaveText(r.failed);
  await expect(form.status).toHaveText("");
  await form.box.scrollIntoViewIfNeeded();
  await snap(page, "k3-api-error");
  expect(state("campaign", campaign.slug)).toMatchObject({ status: "published", reports: 0 });
  fault("report", campaign.slug, false);

  const moderator = await sessionOf(makeMember(null));
  expect(await reportCampaign(request, campaign.slug, { reason: "other" })).toBe(204);
  const reject = `${api}/moderation/campaigns/${campaign.slug}/reject`;
  expect((await request.post(reject, { headers: moderator, data: { reason: "Wrong facts." } })).status()).toBe(204);
  await form.send.click();
  await expect(form.box.getByRole("alert")).toHaveText(r.failed);
  await expect(form.status).toHaveText("");
  expect(await reportCampaign(request, campaign.slug, { reason: "other" })).toBe(404);
  expect(state("campaign", campaign.slug)).toEqual({ id: campaign.slug, status: "rejected", reports: 1, open: 0 });
});
