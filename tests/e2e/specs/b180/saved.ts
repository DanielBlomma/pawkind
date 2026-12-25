import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b12t";

/** The status of the automatic save next to the changed field (B-180): "Saving…", "Saved.", or a short error. */
export const saveStatus = (page: Page) => page.getByRole("main").locator('.draft-save-status[role="status"]:not(:empty)');

/** The editor saved the text of the screen. */
export async function expectSaved(page: Page, locale: Loc) {
  await expect(saveStatus(page)).toHaveText(texts[locale].DraftEditor.saveStatus.saved);
}

/** The API has the photo of the draft: the preview shows it from the API. The draft page uploads it when it opens. */
export async function expectPhotoSaved(page: Page) {
  const image = page.getByRole("main").getByRole("article").getByRole("img");
  await expect(image).toHaveAttribute("src", /^\/api\/shelters\/.+\/photos\//, { timeout: 15_000 });
}

/** The draft is saved automatically, then the link opens the dashboard. */
export async function leaveSaved(page: Page, locale: Loc) {
  await expectSaved(page, locale);
  await page.getByRole("main").getByRole("link", { name: texts[locale].DraftEditor.backToDashboard }).click();
}
