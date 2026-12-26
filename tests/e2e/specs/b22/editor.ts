import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { leaveSaved } from "../b180/saved";

/** Types a new title in the editor. The preview shows it at once (B-179). */
export async function editTitle(page: Page, title: string, locale: Loc = "en") {
  const t = texts[locale].DraftEditor;
  await page.getByRole("main").getByLabel(t.parts.title).fill(title);
  await expect(previewTitle(page)).toHaveText(title);
}

/** Waits until the changed text is saved (B-180). Then the dashboard of the own shelter opens. */
export async function saveText(page: Page, locale: Loc = "en") {
  await leaveSaved(page, locale);
  await expect(page).toHaveURL(`/${locale}/shelters`);
}

/** The title of the campaign in the preview. */
export const previewTitle = (page: Page) => page.getByRole("main").getByRole("article").getByRole("heading", { level: 2 });

/** The card of the campaign with this title on the dashboard. */
export const cardOf = (page: Page, title: string) =>
  page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("heading", { name: title }) });
