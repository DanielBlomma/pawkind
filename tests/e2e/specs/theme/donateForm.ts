import { expect, type Page } from "@playwright/test";

/**
 * The amount step of a donation to Milo: native radios, a text field, a submit button and the Simulated notice.
 * The controls are enabled after the hydration. Since B-54, Discover has no form with these controls.
 */
export async function openDonateForm(page: Page, locale = "en") {
  await page.goto(`/${locale}/campaigns/milo-vaccines/donate`);
  await expect(page.locator("main form button[type=submit]")).toBeEnabled();
}
