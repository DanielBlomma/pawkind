import { expect } from "@playwright/test";

import { texts } from "../../b19/login";
import { test } from "../../consoleErrors";
import { dropCampaign, makeCampaign } from "../../b26/db/campaigns";
import { decision, logInModerator } from "../../b26/moderator";
import { state } from "../records";
import { snap } from "../shots";

const { Moderation: t, Campaign: c } = texts.en;
let yes: ReturnType<typeof makeCampaign>;
let no: ReturnType<typeof makeCampaign>;
test.beforeAll(() => ((yes = makeCampaign("in_review")), (no = makeCampaign("in_review"))));
test.afterAll(() => [yes, no].forEach(({ slug }) => dropCampaign(slug)));
test.use({ document404: true });

/** B-26 criterion 1: the moderator approves one campaign in review and rejects a second one with a reason. */
test("k1: approve a campaign; reject a campaign only with a reason; Discover shows only the approved one", async ({ page }) => {
  await logInModerator(page);
  const ok = decision(page, yes.name);
  await expect(ok.approve).toBeEnabled();
  await ok.approve.click();
  await expect(ok.item).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(t.done.campaign.approve.replace("{name}", yes.name));

  const bad = decision(page, no.name);
  await bad.reject.click();
  await expect(bad.item.getByRole("alert")).toHaveText(t.reasonEmpty);
  expect(state("campaign", no.slug).status).toBe("in_review");
  await bad.reason.fill("The vet letter is for another cat.");
  await bad.reject.click();
  await expect(bad.item).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(t.done.campaign.reject.replace("{name}", no.name));
  await snap(page, "k1-campaign");
  expect(state("campaign", yes.slug).status).toBe("published");
  expect(state("campaign", no.slug).status).toBe("rejected");

  await page.goto("/en");
  const main = page.getByRole("main");
  await expect(main.getByRole("link", { name: yes.name, exact: true })).toHaveCount(1);
  await expect(main.getByRole("link", { name: no.name, exact: true })).toHaveCount(0);
  await page.goto(`/en/campaigns/${no.slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(c.notFoundTitle);
});
