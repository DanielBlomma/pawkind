import { expect, type Page } from "@playwright/test";

import { milo, texts, toPreview, type Loc } from "./b14u";

/** A text with a long word, so the pages must break it at 320 CSS px. */
export const longText = `Milo is well. ${"Vaccinated".repeat(12)}\nThank you.`;

/**
 * The 4 states of the update pages: the empty form, the empty text error, the preview with a photo, and the campaign
 * page with the published update. It calls check on each state.
 */
export async function eachState(page: Page, locale: Loc, check: (state: string) => Promise<void>) {
  const t = texts[locale].Update;
  const main = page.getByRole("main");
  await page.goto(`/${locale}${milo.update}`);
  await expect(main.getByLabel(t.textLabel)).toBeVisible();
  await check("write");
  await main.getByRole("button", { name: t.preview }).click();
  await expect(main.getByRole("alert")).toBeVisible();
  await check("error");
  await toPreview(page, locale, longText, true);
  await expect(main.getByRole("img", { name: texts[locale].Campaign.updatePhotoAlt })).toBeVisible();
  await check("preview");
  await main.getByRole("button", { name: t.publish }).click();
  await expect(page).toHaveURL(/#updates$/);
  await expect(page.locator("main .campaign-updates > li").first().getByRole("img")).toBeVisible();
  await check("campaign");
}

/** The boxes of the text field, the file input, the buttons and the action links of main. */
export function controlBoxes(page: Page) {
  const controls = page.locator("main textarea, main input, main button, main .new-campaign-actions a");
  return controls.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().toJSON() as DOMRect));
}
