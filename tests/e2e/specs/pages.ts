import type { Page } from "@playwright/test";

import { settingNames, settings } from "../../../apps/web/lib/settings";

/** The locales and the pages of the app shell. The path is without the locale prefix. */
export const locales = ["en", "ms"] as const;

export const pages = [
  "",
  "/shelters",
  "/sponsors",
  "/settings",
  "/help",
  "/campaigns/milo-vaccines",
  "/campaigns/milo-vaccines/donate",
  "/campaigns/milo-vaccines/donate/review?amount=20",
  "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST",
  "/campaigns/milo-vaccines/donate/receipt?ref=SIM-NONE-NONE",
  "/campaigns/milo-vaccines/sponsor",
  "/campaigns/no-such-campaign",
  "/sponsors/review?campaigns=milo-vaccines,lucky-rescue&amount=500",
  "/sponsors/confirmation?ref=SIM-PAGE-TEST",
  "/sponsors/confirmation?ref=SIM-NONE-NONE",
  "/sponsors/dashboard",
] as const;

/** The page checks run with no saved setting and with each accessibility setting on. */
export const settingModes = [
  { name: "standard", storage: {} },
  {
    name: "all settings on",
    storage: Object.fromEntries(settingNames.map((name) => [settings[name].key, settings[name].on])),
  },
] as const;

/** Saves the settings in localStorage before each page load, as a user did on an earlier visit. */
export async function saveSettings(page: Page, storage: Record<string, string>) {
  await page.addInitScript((values) => {
    for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
  }, storage);
}

/**
 * A receipt and a sponsorship in the sessionStorage of the tab before each page load,
 * so the receipt page and the sponsorship confirmation have something to show.
 */
export async function saveReceipt(page: Page) {
  await page.addInitScript(() => {
    const receipt = { reference: "SIM-PAGE-TEST", campaignId: "milo-vaccines", amount: 20, date: "2026-12-16" };
    sessionStorage.setItem("pawkind-receipts", JSON.stringify({ [receipt.reference]: receipt }));
    const parts = [
      { campaignId: "milo-vaccines", amount: 250 },
      { campaignId: "lucky-rescue", amount: 250 },
    ];
    const sponsorship = { reference: "SIM-PAGE-TEST", amount: 500, parts, date: "2026-12-17" };
    sessionStorage.setItem("pawkind-sponsorships", JSON.stringify({ [sponsorship.reference]: sponsorship }));
  });
}
