import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { takePictures } from "../proofSteps";
import { expectCampaignNotFound } from "./expectCampaignNotFound";
import { locales, routes } from "./steps";

test.use({ document404: true });

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled });

    for (const { name, suffix } of routes) {
      for (const locale of locales) {
        const path = `/${locale}/campaigns/unknown${suffix}`;
        test(`${name} ${path} shows the campaign 404 page in ${locale}`, async ({ page }) => {
          const response = await page.goto(path);
          expect(response?.status()).toBe(404);
          expect(new URL(page.url()).pathname).toBe(path);
          if (javaScriptEnabled) await page.waitForLoadState("networkidle");
          await expectCampaignNotFound(page, locale);
          const picture = `${javaScriptEnabled ? name.toLowerCase() : "k3"}${locale === "en" ? "" : "-ms"}${suffix ? "-donate" : ""}`;
          if (javaScriptEnabled || name === "K1") await takePictures(page, picture, false);
        });
      }
    }
  });
}
