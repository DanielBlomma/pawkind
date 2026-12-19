import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { locales, logIn } from "../../b19/login";
import { provenancePath } from "../../b32/provenance";
import { logInModerator } from "../../b26/moderator";
import { test } from "../../consoleErrors";
import { call, cookieOf, moderation, newDraft, own } from "../api";
import { noneIn, onlyFixedFields, pageHasNone, privateData } from "../private";
import { drop } from "../records";
import { storePrivate, storedTypes } from "../setup";
import { shoot } from "../shot";

// B-32 criterion 4: the page and the API show no secret and no private free text.
for (const locale of locales) {
  test(`${locale}: no secret and no private text in the history`, async ({ page, browser, request }) => {
    const d = privateData();
    const account = makeMember("selangor-stray-care");
    await logIn(page, account, locale);
    const member = await cookieOf(page);
    const slug = await newDraft(request, member, d.care, d.file);
    const moderator = await browser.newPage();
    try {
      const staff = await logInModerator(moderator, locale);
      const mod = await cookieOf(moderator);
      await storePrivate(request, member, mod, slug, d);
      const hidden = [...Object.values(d), account.email, staff.email];
      const answers = [await call(request, `${own(slug)}/provenance`, member), await call(request, `${moderation(slug)}/provenance`, mod)];
      for (const answer of answers) {
        expect(answer.status).toBe(200);
        expect(answer.json.map((e: { type: string }) => e.type)).toEqual(storedTypes);
        noneIn(answer.body, hidden);
      }
      const ids = onlyFixedFields(answers[0].json);
      for (const viewer of [page, moderator]) {
        await viewer.goto(provenancePath(locale, slug));
        await pageHasNone(viewer, [...hidden, ...ids]);
      }
      await shoot(page, `k4-${locale}`);
    } finally {
      drop(slug);
    }
  });
}
