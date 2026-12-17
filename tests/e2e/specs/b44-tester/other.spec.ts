import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectCampaignNotFound } from "./expectCampaignNotFound";
import { messages, routes } from "./steps";

test.use({ document404: true });

test.describe("JavaScript off", () => {
  test.use({ javaScriptEnabled: false });
  for (const { name, suffix } of routes) {
    test(`${name} an id of 8000 characters gives the campaign 404 page in ms`, async ({ page }) => {
      const response = await page.goto(`/ms/campaigns/${"x".repeat(8000)}${suffix}`);
      expect(response?.status()).toBe(404);
      await expectCampaignNotFound(page, "ms");
    });
  }
});

test("an unknown locale does not show a campaign page", async ({ page }) => {
  for (const id of ["milo-vaccines", "unknown"]) {
    const response = await page.goto(`/fr/campaigns/${id}`);
    expect(response?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe(`/en/fr/campaigns/${id}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages.en.NotFound.title);
  }
});
