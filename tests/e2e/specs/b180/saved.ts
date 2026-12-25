import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b12t";

/** The status of the automatic save near the text fields (B-180): "Saving…", "Saved.", or a short error. */
export const saveStatus = (page: Page) => page.getByRole("main").locator('.draft-save-status[role="status"]');

/** The editor saved the text of the screen. */
export async function expectSaved(page: Page, locale: Loc) {
  await expect(saveStatus(page)).toHaveText(texts[locale].DraftEditor.saveStatus.saved);
}

/** The draft is saved automatically, then the link opens the dashboard. */
export async function leaveSaved(page: Page, locale: Loc) {
  await expectSaved(page, locale);
  await page.getByRole("main").getByRole("link", { name: texts[locale].DraftEditor.backToDashboard }).click();
}
