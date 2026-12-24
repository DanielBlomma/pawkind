import { expect } from "@playwright/test";

import { makeMember } from "../../b19/accounts";
import { locales, logIn } from "../../b19/login";
import { member } from "../../b62t/api";
import { test } from "../../consoleErrors";
import { call, cookieOf, moderation, newDraft, own } from "../api";
import { draftDone } from "../draftDone";
import { logInLink, sameNoAccess } from "../noAccess";
import { drop } from "../records";
import { shoot } from "../shot";

// B-32 criterion 3: a member of another shelter sees no history on the page, and the API refuses it.
for (const locale of locales) {
  test(`${locale}: a member of another shelter has no access`, async ({ page, request }) => {
    const selangor = await member(request, "selangor-stray-care");
    const slug = await newDraft(request, selangor, "Eye check.", "a.pdf");
    try {
      await draftDone(request, selangor, slug);
      await logIn(page, makeMember("paws-haven-kl"), locale);
      await sameNoAccess(page, locale, [slug, "bella-leg-surgery", "no-such-campaign"]);
      await expect(logInLink(page, locale)).toHaveCount(0);
      await shoot(page, `k3-${locale}`);
      const paws = await cookieOf(page);
      for (const campaign of [slug, "bella-leg-surgery"]) {
        expect((await call(request, `${own(campaign)}/provenance`, paws)).status).toBe(403);
        expect((await call(request, `${own(campaign, "paws-haven-kl")}/provenance`, paws)).status).toBe(404);
        expect((await call(request, `${moderation(campaign)}/provenance`, paws)).status).toBe(403);
      }
      // The demo shelter is open for GET in other endpoints, but not for the history of a member of another shelter.
      expect((await call(request, `${own("milo-vaccines", "paws-haven-kl")}/provenance`, selangor)).status).toBe(403);
    } finally {
      drop(slug);
    }
  });
}
