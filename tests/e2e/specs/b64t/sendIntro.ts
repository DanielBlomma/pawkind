import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";

/** The old label of the shelter button before B-66. The messages do not have it now. */
export const oldApprove = { en: "Approve and publish", ms: "Luluskan dan terbitkan" } as const;

/** An approved own shelter (B-66): the intro tells it to send to the moderator, with Send and no Approve button. */
export async function expectSendIntro(page: Page, locale: Loc) {
  const d = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await expect(main.locator(".draft-editor > p").first()).toHaveText(d.previewIntroSend);
  await expect(main.getByRole("status").filter({ hasText: texts[locale].Shelter.waiting })).toHaveCount(0);
  await expectSeen(main.getByRole("button", { name: d.send }));
  await expect(main.getByRole("button", { name: oldApprove[locale] })).toHaveCount(0);
}
