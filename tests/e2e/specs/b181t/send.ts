import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { openDraft } from "../b13t";
import { toPreview } from "../b14u";

/** The demo shelter makes Luna and sends it to the demo moderator; the dashboard opens. */
export async function sendCampaign(page: Page, locale: Loc) {
  const main = page.getByRole("main");
  await openDraft(page, locale);
  await main.getByRole("button", { name: texts[locale].DraftEditor.preview }).click();
  await main.getByRole("button", { name: texts[locale].DraftEditor.send }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
}

/** The demo shelter sends an update of Milo to the demo moderator, then the dashboard opens. */
export async function sendUpdate(page: Page, locale: Loc, text: string) {
  await toPreview(page, locale, text);
  await page.getByRole("main").getByRole("button", { name: texts[locale].Update.send }).click();
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
}
