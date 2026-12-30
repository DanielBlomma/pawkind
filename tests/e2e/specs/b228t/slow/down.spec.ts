import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { test } from "../api";
import { expectCampaigns } from "../campaigns";
import { expectShelters } from "../shelters";
import { discoverReads, picture, timedVisit, views } from "../visit";

// B-228 criterion 1: the API starts after a pause, and its first answers come after 7 s. The old limit was 5 s.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
const startMs = 7000;

for (const { locale, viewport } of views) {
  test(`/${locale} at ${viewport.width}: the first visit after a pause shows the shelters and the campaigns`, async ({ page, startApi }) => {
    await page.setViewportSize(viewport);
    const api = await startApi(() => "ok", startMs);
    const waited = await timedVisit(page, `/${locale}`, async () => {
      await expectShelters(page, locale);
      await expectCampaigns(page, locale);
    });
    await picture(page, `slow-${locale}`);
    expect(waited, "the visit waited for the start").toBeGreaterThanOrEqual(startMs);
    expect(discoverReads(api.log)).toEqual([`GET /campaigns?locale=${locale} 200`, "GET /shelter-pages 200"]);
  });
}
