import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { texts, type Loc } from "../b19/login";
import { axeInEachTheme } from "../b62/axe";
import { removePhotos } from "./db";
import { draftWithTitle, send } from "./steps";

/**
 * A campaign without a photo: axe on the editor with the language hint, on the preview with the place and photo
 * fields, and on the list of the missing parts. Then the photo and the send. Gives the id.
 */
export async function sendWithAxe(page: Page, locale: Loc, title: string) {
  const t = texts[locale];
  const main = page.getByRole("main");
  const id = await draftWithTitle(page, locale, title);
  removePhotos(id);
  await page.reload();
  await expect(main.getByLabel(t.DraftEditor.parts.title)).toBeEnabled();
  await axeInEachTheme(page);
  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(main.getByLabel(t.NewCampaign.photoLabel)).toBeVisible();
  await axeInEachTheme(page);
  await main.getByRole("button", { name: t.DraftEditor.send }).click();
  await expect(main.getByRole("alert")).toContainText(t.OwnCampaign.incomplete);
  await axeInEachTheme(page);
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("article").getByRole("img")).toBeVisible();
  await send(page, locale, title, id);
  return id;
}
