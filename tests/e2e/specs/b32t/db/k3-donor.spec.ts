import { expect, request as fresh } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { member } from "../../b62t/api";
import { test } from "../../consoleErrors";
import { call, moderation, newDraft, own } from "../api";
import { draftDone } from "../draftDone";
import { logInLink, noHistoryLink, sameNoAccess } from "../noAccess";
import { drop } from "../records";
import { shoot } from "../shot";
import { memberSees } from "../watched";

// B-32 criterion 3: a donor without login sees no history and no link to it, for a draft and a published campaign.
for (const locale of locales) {
  test(`${locale}: a donor has no access and no link`, async ({ page, browser, request }) => {
    const p = texts[locale].Provenance;
    const selangor = await member(request, "selangor-stray-care");
    const slug = await newDraft(request, selangor, "Eye check.", "a.pdf");
    try {
      await draftDone(request, selangor, slug);
      const lines = [[p.what.ai_draft, p.statuses.succeeded, p.noModel]];
      expect(await memberSees(browser, "selangor-stray-care", locale, `/${locale}/provenance/${slug}`)).toEqual(lines);
      await sameNoAccess(page, locale, [slug, "bella-leg-surgery", "no-such-campaign"]);
      await expect(logInLink(page, locale)).toBeVisible();
      await shoot(page, `k3-donor-${locale}`);
      await noHistoryLink(page, `/${locale}/campaigns/bella-leg-surgery`);
      await noHistoryLink(page, `/${locale}/shelters/demo`);
      const anonymous = await fresh.newContext();
      for (const path of [own(slug), moderation(slug), own("bella-leg-surgery")]) {
        expect((await call(anonymous, `${path}/provenance`)).status, path).toBe(401);
      }
    } finally {
      drop(slug);
    }
  });
}
