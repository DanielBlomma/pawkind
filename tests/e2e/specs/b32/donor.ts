import type { Browser } from "@playwright/test";

export const campaign = "bella-leg-surgery"; // A published seed campaign of selangor-stray-care.

/** The update texts on the campaign page, as a donor without login sees them. */
export async function donorSees(browser: Browser, locale: string) {
  const donor = await browser.newPage();
  await donor.goto(`/${locale}/campaigns/${campaign}`);
  const items = await donor.locator(".campaign-updates .campaign-update-text").allTextContents();
  await donor.close();
  return items;
}
