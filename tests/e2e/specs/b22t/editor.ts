import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** Waits for the editor of the new API draft and gives the campaign id of its address. */
export async function editorId(page: Page, locale: Loc = "en") {
  await expect(page).toHaveURL(new RegExp(`/${locale}/shelters/drafts/[^/?]+\\?dashboard=own$`));
  await expect(page.getByRole("main").getByLabel(texts[locale].DraftEditor.parts.story)).toBeEnabled();
  return new URL(page.url()).pathname.split("/").at(-1) as string;
}

/** Types a story in the editor and pushes Preview. */
export async function previewStory(page: Page, story: string, locale: Loc = "en") {
  const t = texts[locale].DraftEditor;
  await page.getByRole("main").getByLabel(t.parts.story).fill(story);
  await page.getByRole("main").getByRole("button", { name: t.preview }).click();
}

/** From the preview: Back to edit, a new title, then Preview again. */
export async function newTitle(page: Page, title: string, locale: Loc = "en") {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await main.getByRole("button", { name: t.backToEdit }).click();
  await main.getByLabel(t.parts.title).fill(title);
  await main.getByRole("button", { name: t.preview }).click();
}
