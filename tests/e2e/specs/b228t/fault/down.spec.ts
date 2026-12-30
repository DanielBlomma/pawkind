import { expect, type Page } from "@playwright/test";

import { downPort } from "../../b20t/down";
import type { Locale } from "../../campaignText";
import { test } from "../api";
import { expectNoCampaigns, expectNoShelters, expectTryAgain } from "../missing";
import { discoverReads, picture, timedVisit, views } from "../visit";

// B-228 criterion 2: a real fault of the API shows the load error at once, not after the limit of a read.
test.skip(!downPort, "Only for the API down run (down.config.ts).");
const atOnceMs = 3000;

async function expectErrors(page: Page, locale: Locale, name: string) {
  expect(await timedVisit(page, `/${locale}`)).toBeLessThan(atOnceMs);
  await expectNoShelters(page, locale);
  await expectNoCampaigns(page, locale);
  await picture(page, `${name}-${locale}`);
}

for (const { locale, viewport } of views) {
  test.describe(() => {
    test.use({ viewport });

    test(`/${locale} at ${viewport.width}: a refused connection gives the errors at once, and Try again works`, async ({ page, startApi }) => {
      await expectErrors(page, locale, "refused");
      await startApi(() => "ok");
      await expectTryAgain(page, locale, "#map");
    });

    test(`/${locale} at ${viewport.width}: a status 503 gives the errors at once, and Try again works`, async ({ page, startApi }) => {
      const api = await startApi(() => "fail");
      await expectErrors(page, locale, "503");
      expect(discoverReads(api.log)).toEqual([`fail /campaigns?locale=${locale}`, "fail /shelter-pages"]);
      api.rule = () => "ok";
      await expectTryAgain(page, locale, "#campaigns");
    });
  });
}
