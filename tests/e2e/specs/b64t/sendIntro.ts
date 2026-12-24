import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

/** An approved own shelter (B-66): the intro tells it to send to the moderator, with Send and no Approve button. */
export async function expectSendIntro(page: Page, locale: Loc) {
  const d = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await expect(main.locator(".draft-editor > p").first()).toHaveText(d.previewIntroSend);
  await expect(main.getByRole("status").filter({ hasText: texts[locale].Shelter.waiting })).toHaveCount(0);
  await expect(main.getByRole("button", { name: d.send })).toBeVisible();
  await expect(main.getByRole("button", { name: d.approve })).toHaveCount(0);
}
