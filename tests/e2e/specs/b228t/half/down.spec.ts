import { expect } from "@playwright/test";

import { downPort } from "../../b20t/down";
import { messages } from "../../campaignText";
import { test } from "../api";
import { expectNoCampaigns, expectNoShelters } from "../missing";
import { expectCampaigns, expectShelters } from "../parts";
import { discoverReads, picture, views } from "../visit";

// B-228 criterion 2: only one of the two reads of Discover fails. The other part still shows its data.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

for (const { locale, viewport } of views) {
  test.describe(() => {
    test.use({ viewport });

    test(`/${locale} at ${viewport.width}: only the shelters fail, and the campaigns show`, async ({ page, startApi }) => {
      const api = await startApi((path) => (path === "/shelter-pages" ? "fail" : "ok"));
      await page.goto(`/${locale}`);
      expect(discoverReads(api.log)).toEqual(["fail /shelter-pages", `ok /campaigns?locale=${locale}`]);
      await expectNoShelters(page, locale);
      await expectCampaigns(page, locale);
      await picture(page, `half-shelters-${locale}`);
    });

    test(`/${locale} at ${viewport.width}: only the campaigns fail, and the shelters show`, async ({ page, startApi }) => {
      const api = await startApi((path) => (path === "/shelter-pages" ? "ok" : "fail"));
      await page.goto(`/${locale}`);
      expect(discoverReads(api.log)).toEqual([`fail /campaigns?locale=${locale}`, "ok /shelter-pages"]);
      await expectNoCampaigns(page, locale);
      await picture(page, `half-campaigns-${locale}`);
      await expectShelters(page, locale);
      // The app does not know the campaigns of the shelter, so the card does not say that there are none.
      await expect(page.locator("#map .map-entry")).toHaveCount(0);
      await expect(page.getByText(messages(locale).DiscoverMap.none)).toHaveCount(0);
    });
  });
}
