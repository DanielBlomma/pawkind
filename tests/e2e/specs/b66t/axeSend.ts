import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { texts, type Loc } from "../b19/login";
import { approvedShelter, saveInApi } from "../b22/steps";
import { axeInEachTheme } from "../b62/axe";
import { removePhotos } from "../b66/db";
import { writeParts } from "./stub";

/**
 * A campaign without a photo and a shelter without a place: axe on the editor, on the preview with the place and photo
 * fields, and on the list of the missing parts. Then the place, the photo and the send. It does not wait for the job.
 */
export async function sendWithAxe(page: Page, locale: Loc, title: string) {
  const t = texts[locale];
  const main = page.getByRole("main");
  const send = main.getByRole("button", { name: t.DraftEditor.send });
  await approvedShelter(page, locale);
  const id = await saveInApi(page, locale);
  removePhotos(id);
  await page.reload();
  await expect(main.getByLabel(t.DraftEditor.parts.title)).toBeEnabled();
  await axeInEachTheme(page);
  await writeParts(page, locale, title);
  await expect(main.getByLabel(t.NewCampaign.photoLabel)).toBeVisible();
  await axeInEachTheme(page);
  await send.click();
  await expect(main.getByRole("alert")).toContainText(t.OwnCampaign.incomplete);
  await axeInEachTheme(page);
  await main.getByLabel(t.DraftEditor.placeLabel).selectOption("kedah");
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("article").getByRole("img")).toBeVisible();
  await send.click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  return id;
}
