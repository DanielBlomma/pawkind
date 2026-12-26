import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectSeen } from "../b158t/seen";
import { introOf } from "./flow";

/** The old label of the shelter button before B-66. The messages do not have it now. */
export const oldApprove = { en: "Approve and publish", ms: "Luluskan dan terbitkan" } as const;

/** An approved own shelter (B-66): the short intro, with Send and no Approve button. */
export async function expectSendIntro(page: Page, locale: Loc) {
  const d = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await expect(introOf(page)).toHaveText(d.previewIntroOnly);
  await expect(main.getByRole("status").filter({ hasText: texts[locale].Shelter.waiting })).toHaveCount(0);
  await expectSeen(main.getByRole("button", { name: d.send }));
  await expect(main.getByRole("button", { name: oldApprove[locale] })).toHaveCount(0);
}
