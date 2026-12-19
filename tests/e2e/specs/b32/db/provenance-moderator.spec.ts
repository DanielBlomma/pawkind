import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { dropCampaign, makeCampaign } from "../../b26/db/campaigns";
import { decision, logInModerator } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { memberSees, provenanceLines, provenancePath } from "../provenance";

// B-32 T3 criteria 2 and 4: the moderator opens the history from the queue. A member of the shelter sees the same.
for (const locale of locales) {
  test(`${locale}: the moderator and a member see the decision, not its reason`, async ({ page, browser }) => {
    const p = texts[locale].Provenance;
    const campaign = makeCampaign("in_review"); // A campaign of paws-haven-kl.
    const reason = `Private reason ${randomUUID()}`;
    const [path, name] = [provenancePath(locale, campaign.slug), locale === "en" ? campaign.name : `${campaign.name} (ms)`];
    try {
      const moderator = await logInModerator(page, locale);
      const { item, reason: field, reject } = decision(page, name, locale);
      await item.getByRole("link", { name: p.moderationLink.replace("{name}", name) }).click();
      await expect(page).toHaveURL(path);
      await expect(page.getByRole("main").getByText(p.empty)).toBeVisible();
      await page.goBack();
      await expect(reject).toBeEnabled();
      await field.fill(reason);
      await reject.click();
      await expect(item).toHaveCount(0);
      await page.goto(path);
      const lines = [[p.what.moderator_decision, p.statuses.rejected, p.roles.moderator]];
      expect(await provenanceLines(page, locale)).toEqual(lines);
      const text = await page.getByRole("main").textContent();
      for (const hidden of [reason, moderator.email]) expect(text).not.toContain(hidden);
      expect(await memberSees(browser, "paws-haven-kl", locale, path)).toEqual(lines);
    } finally {
      dropCampaign(campaign.slug);
    }
  });
}
