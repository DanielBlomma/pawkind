import { expect } from "@playwright/test";

import { expectSeen } from "../../axeStates/seen";
import { apiURL } from "../../b20t/api";
import { downPort } from "../../b20t/down";
import { sql } from "../../b28/db";
import { messages } from "../../campaignText";
import { newDonor } from "../../donate/b138/donor";
import { test } from "../api";
import { expectCampaigns, expectShelters } from "../parts";
import { picture, timedVisit, views } from "../visit";

// B-228 criterion 1: a logged-in donor makes the first visit after a pause. The API also starts for the session.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
const startMs = 7000;

for (const { locale, viewport } of [views[0], views[3]]) {
  test(`/${locale} at ${viewport.width}: the header of a logged-in donor shows My animals`, async ({ page, startApi }) => {
    await page.setViewportSize(viewport);
    await newDonor(page);
    const { email } = await (await page.request.get(`${apiURL}/auth/me`)).json();
    try {
      const api = await startApi(() => "ok", startMs);
      const waited = await timedVisit(page, `/${locale}`);
      expect(api.log).toContain("ok /auth/me");
      const link = page.getByRole("banner").getByRole("link", { name: messages(locale).Nav.myAnimals });
      await expectSeen(link);
      await expectShelters(page, locale);
      await expectCampaigns(page, locale);
      expect(waited, "the visit waited for the start").toBeGreaterThanOrEqual(startMs);
      await picture(page, "first-donor");
    } finally {
      sql("DELETE FROM donors WHERE email = :email", { email });
    }
  });
}
