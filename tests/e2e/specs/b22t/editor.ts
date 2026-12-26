import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { cardOf, saveText } from "../b22/editor";

/** Waits for the editor of the new API draft and gives the campaign id of its address. */
export async function editorId(page: Page, locale: Loc = "en") {
  await expect(page).toHaveURL(new RegExp(`/${locale}/shelters/drafts/[^/?]+\\?dashboard=own$`));
  await expect(page.getByRole("main").getByLabel(texts[locale].DraftEditor.parts.story)).toBeEnabled();
  return new URL(page.url()).pathname.split("/").at(-1) as string;
}

/** Types a story in the editor. The preview shows it at once (B-179). */
export async function previewStory(page: Page, story: string, locale: Loc = "en") {
  const t = texts[locale].DraftEditor;
  await page.getByRole("main").getByLabel(t.parts.story).fill(story);
  await expect(page.getByRole("main").getByRole("article")).toContainText(story);
}

/** The changed text is saved, then the draft with this title opens again from the dashboard. */
export async function saveAndOpen(page: Page, title: string, locale: Loc = "en") {
  await saveText(page, locale);
  await cardOf(page, title).getByRole("link", { name: texts[locale].DraftEditor.editLink }).click();
  await editorId(page, locale);
}
