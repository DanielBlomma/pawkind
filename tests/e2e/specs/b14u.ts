import { expect, type Page } from "@playwright/test";

import { campaigns } from "../../../apps/web/lib/campaigns";
import { formatDate } from "../../../apps/web/lib/date";
import { localDate } from "../../../apps/web/lib/receipts";
import { photo, texts, type Loc } from "./b12t";

/** Helpers of the B-14 update specs (b14u-*.spec.ts). Milo is a published campaign of the demo shelter. */
export { locales, texts, type Loc } from "./b12t";
const id = "milo-vaccines";
export const milo = { id, update: `/campaigns/${id}/update`, name: campaigns.find((item) => item.id === id)!.name };
export const today = (locale: Loc) => formatDate(localDate(new Date()), locale);

/** Opens the update page of Milo, types the text, optionally selects a photo, and opens the preview. */
export async function toPreview(page: Page, locale: Loc, text: string, withPhoto = false) {
  const t = texts[locale].Update;
  const main = page.getByRole("main");
  await page.goto(`/${locale}${milo.update}`);
  await main.getByLabel(t.textLabel).fill(text);
  if (withPhoto) {
    await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
    await expect(main.getByText(/luna\.png/)).toBeVisible();
  }
  await main.getByRole("button", { name: t.preview }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.previewTitle);
}

/** The first update on the campaign page. */
export const firstUpdate = (page: Page) => page.locator("main .campaign-updates > li").first();

/** The first update on the campaign page has the date of today, the text and the photo. */
export async function expectUpdate(page: Page, locale: Loc, text: string) {
  await expect(firstUpdate(page).locator("time")).toHaveText(today(locale));
  await expect(firstUpdate(page).locator("p")).toHaveText(text);
  await expect(firstUpdate(page).getByRole("img", { name: texts[locale].Campaign.updatePhotoAlt })).toBeVisible();
}
