import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { knownCampaignPages } from "../knownCampaignPages";
import { takePictures } from "../proofSteps";
import { locales, messages, suffixOf } from "./steps";

const pages = knownCampaignPages;

// K2 keeps the behaviour from before the change: a valid campaign and its sub-pages still work.
for (const locale of locales) {
  test(`K2 the valid campaign /${locale}/campaigns/milo-vaccines and its sub-pages still work in ${locale}`, async ({
    page,
  }) => {
    for (const { path, h1 } of pages) {
      const response = await page.request.get(`/${locale}${path}`, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      expect(html, path).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
      expect(html, path).toContain(`<h1>${h1[locale]}</h1>`);
    }

    const response = await page.goto(`/${locale}/campaigns/milo-vaccines`);
    expect(response?.status()).toBe(200);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(pages[0].h1[locale]);
    await takePictures(page, `k2${suffixOf(locale)}`);
    await page.getByRole("link", { name: messages[locale].Campaign.donate.replace("{animal}", "Milo") }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(pages[2].h1[locale]);
  });
}
