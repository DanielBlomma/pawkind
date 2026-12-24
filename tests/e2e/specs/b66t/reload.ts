import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { texts, type Loc } from "../b19/login";
import { stored } from "../b22t/db";

/**
 * A reload in the middle of the flow, after the send saved the place but refused the campaign: the preview has no
 * place field and asks for the photo. The photo, then the send: the campaign is in review.
 */
export async function sendAfterReload(page: Page, locale: Loc, id: string) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await page.reload();
  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(main.getByLabel(t.NewCampaign.photoLabel)).toBeVisible();
  await expect(main.getByLabel(t.DraftEditor.placeLabel)).toHaveCount(0);
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("article").getByRole("img")).toBeVisible();
  await main.getByRole("button", { name: t.DraftEditor.send }).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  expect(stored(id).status).toBe("in_review");
}
