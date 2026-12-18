import type { Page } from "@playwright/test";

import { settingNames, settings } from "../../../apps/web/lib/settings";

export { saveReceipt } from "./saveReceipt";

/** The locales and the pages of the app shell. The path is without the locale prefix. */
export const locales = ["en", "ms"] as const;

export const pages = [
  "",
  "/shelters",
  "/shelters/demo",
  "/shelters/login",
  "/shelters/signup",
  "/shelters/new",
  "/sponsors",
  "/settings",
  "/help",
  "/campaigns/milo-vaccines",
  "/campaigns/milo-vaccines/donate",
  "/campaigns/milo-vaccines/donate/review?amount=20",
  "/campaigns/milo-vaccines/donate/receipt?ref=SIM-PAGE-TEST",
  "/campaigns/milo-vaccines/donate/receipt?ref=SIM-NONE-NONE",
  "/campaigns/milo-vaccines/sponsor",
  "/campaigns/milo-vaccines/update",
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
