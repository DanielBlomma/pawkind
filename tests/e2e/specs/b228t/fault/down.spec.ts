import { expect, type Page } from "@playwright/test";

import { downPort } from "../../b20t/down";
import type { Locale } from "../../campaignText";
import { test } from "../api";
import { expectCampaigns, expectNoCampaigns } from "../campaigns";
import { expectRefused } from "../refused";
import { tryAgain } from "../seen";
import { expectNoShelters, expectShelters } from "../shelters";
import { discoverReads, picture, timedVisit, views } from "../visit";

// B-228 criterion 2: a real fault shows the errors at once.
test.skip(!downPort, "Only for the API down run (down.config.ts).");

async function expectErrors(page: Page, locale: Locale, name: string) {
  const errors = async () => {
    await expectNoShelters(page, locale);
    await expectNoCampaigns(page, locale);
  };
  expect(await timedVisit(page, `/${locale}`, errors)).toBeLessThan(3000);
  await picture(page, `${name}-${locale}`);
}

async function expectTryAgain(page: Page, locale: Locale, part: "#map" | "#campaigns", name: string) {
  await tryAgain(page, locale, part).click();
  await expectShelters(page, locale);
  await expectCampaigns(page, locale);
  await picture(page, `${name}-again-${locale}`);
}

for (const { locale, viewport } of views) {
  test(`/${locale} at ${viewport.width}: a refused connection`, async ({ page, startApi }) => {
    await page.setViewportSize(viewport);
    await expectRefused();
    await expectErrors(page, locale, "refused");
    await startApi(() => "ok");
    await expectTryAgain(page, locale, "#map", "refused");
  });

  test(`/${locale} at ${viewport.width}: a status 503`, async ({ page, startApi }) => {
    await page.setViewportSize(viewport);
    const api = await startApi(() => "fail");
    await expectErrors(page, locale, "503");
    expect(discoverReads(api.log)).toEqual([`GET /campaigns?locale=${locale} 503`, "GET /shelter-pages 503"]);
    api.rule = () => "ok";
    await expectTryAgain(page, locale, "#campaigns", "503");
  });
}
