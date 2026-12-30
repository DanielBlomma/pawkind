import { expect } from "@playwright/test";

import { apiURL } from "../../b20t/api";
import { downPort } from "../../b20t/down";
import { sql } from "../../b28/db";
import { messages } from "../../campaignText";
import { newEmail, password } from "../../donate/b119/donor";
import { test } from "../api";
import { expectCampaigns } from "../campaigns";
import { seeAll } from "../seen";
import { expectShelters } from "../shelters";
import { picture, timedVisit, views } from "../visit";

// B-228 criterion 1: a logged-in donor makes the first visit after a pause. The session is also a read of the API.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
const startMs = 7000;

for (const { locale, viewport } of [views[0], views[3]]) {
  test(`/${locale} at ${viewport.width}: the header of a logged-in donor shows My animals`, async ({ page, startApi }) => {
    await page.setViewportSize(viewport);
    const data = { email: newEmail(), password };
    try {
      expect((await page.request.post(`${apiURL}/auth/donor-signup`, { data })).status()).toBe(201);
      expect((await page.request.post(`${apiURL}/auth/login`, { data })).status()).toBe(200);
      const api = await startApi(() => "ok", startMs);
      const waited = await timedVisit(page, `/${locale}`, async () => {
        await seeAll(page.getByRole("banner").getByRole("link", { name: messages(locale).Nav.myAnimals }), 1);
        await expectShelters(page, locale);
        await expectCampaigns(page, locale);
      });
      await picture(page, "first-donor");
      expect(waited, "the visit waited for the start").toBeGreaterThanOrEqual(startMs);
      expect(api.log).toContain("GET /auth/me 200");
    } finally {
      sql("DELETE FROM donors WHERE email = :email", { email: data.email });
    }
  });
}
