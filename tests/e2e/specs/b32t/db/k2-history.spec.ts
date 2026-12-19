import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { locales, logIn } from "../../b19/login";
import { provenanceLines, provenancePath } from "../../b32/provenance";
import { logInModerator } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { call, cookieOf, draftDone, newDraft, own } from "../api";
import { history } from "../expected";
import { openFromDashboard, openFromQueue, rejectInQueue } from "../queue";
import { drop, setModel } from "../records";
import { shoot } from "../shot";

// B-32 criterion 2: a member and the moderator see the same history of a campaign.
for (const locale of locales) {
  test(`${locale}: a member and the moderator see the history`, async ({ page, browser, request }) => {
    const model = `gpt-e2e-${randomUUID().slice(0, 6)}`;
    const [lines, moderator] = [history(locale, model), await browser.newPage()];
    await logIn(page, makeMember("selangor-stray-care"), locale);
    const member = await cookieOf(page);
    const slug = await newDraft(request, member, "Eye check.", "a.pdf");
    try {
      await draftDone(request, member, slug);
      setModel(slug, model);
      expect((await call(request, `${own(slug)}/publish`, member, { revision: 1 })).status).toBe(200);
      await logInModerator(moderator, locale);
      await openFromQueue(moderator, slug, locale);
      expect(await provenanceLines(moderator, locale)).toEqual(lines.slice(0, 2));
      await moderator.goBack();
      await rejectInQueue(moderator, slug, "Not clear.", locale);
      await moderator.goto(provenancePath(locale, slug));
      expect(await provenanceLines(moderator, locale)).toEqual(lines);
      await shoot(moderator, `k2-moderator-${locale}`);
      await openFromDashboard(page, slug, locale);
      expect(await provenanceLines(page, locale)).toEqual(lines);
      await shoot(page, locale === "en" ? "k2" : "k2-ms");
    } finally {
      drop(slug);
    }
  });
}
