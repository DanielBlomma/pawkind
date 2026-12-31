import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { messages } from "../../campaignText";
import { test } from "../api";
import { expectCampaigns, expectNoCampaigns } from "../campaigns";
import { expectNoShelters, expectShelters } from "../shelters";
import { discoverReads, picture, views } from "../visit";

// B-228 criterion 2: only one of the two reads of Discover fails. The other part still shows its data.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const { locale, viewport } of views) {
  test(`/${locale} at ${viewport.width}: only the shelters fail, and the campaigns show`, async ({ page, startApi }) => {
    await page.setViewportSize(viewport);
    const api = await startApi((path) => (path === "/shelter-pages" ? "fail" : "ok"));
    await page.goto(`/${locale}`);
    expect(discoverReads(api.log)).toEqual([`GET /campaigns?locale=${locale} 200`, "GET /shelter-pages 503"]);
    await expectNoShelters(page, locale);
    await expectCampaigns(page, locale);
    await picture(page, `half-no-shelters-${locale}`);
  });

  test(`/${locale} at ${viewport.width}: only the campaigns fail, and the shelters show`, async ({ page, startApi }) => {
    await page.setViewportSize(viewport);
    const api = await startApi((path) => (path.startsWith("/campaigns?") ? "fail" : "ok"));
    await page.goto(`/${locale}`);
    expect(discoverReads(api.log)).toEqual([`GET /campaigns?locale=${locale} 503`, "GET /shelter-pages 200"]);
    await expectNoCampaigns(page, locale);
    await expectShelters(page, locale);
    // The app does not know the campaigns of the shelter, so the card does not say that there are none.
    await expect(page.locator("#map .map-entry")).toHaveCount(0);
    await expect(page.getByText(messages(locale).DiscoverMap.none)).toHaveCount(0);
    await picture(page, `half-no-campaigns-${locale}`);
  });
}
