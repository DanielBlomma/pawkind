import { expect, type Page } from "@playwright/test";

import { expectSeen } from "../axeStates/seen";
import { texts, type Loc } from "../b19/login";
import { editTitle } from "../b22/editor";
import { sendButton } from "../b22/send";
import { saveAndOpen } from "../b22t/editor";
import { expectSaved, makeDraft, toStep2, type File } from "../b156/steps";
import { translationJob } from "../b66/db";

/** From the own dashboard: a draft with this file, saved in the API. The editor of the draft is open. Gives its id. */
export async function draftWith(page: Page, locale: Loc, file: File) {
  await toStep2(page, locale, file);
  const id = await makeDraft(page, locale);
  await expectSaved(page, locale);
  return id;
}

/** The open draft gets this title, and the shelter sends it to the moderator. The dashboard is open at the end. */
export async function sendDraft(page: Page, locale: Loc, id: string, title: string) {
  await editTitle(page, title, locale);
  await saveAndOpen(page, title, locale);
  await (await sendButton(page, locale)).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", "unavailable"]]);
}

/** A draft whose file never comes to the API: from now on, each upload of the page fails. Gives its id. */
export async function draftWithoutFile(page: Page, locale: Loc, file: File) {
  await toStep2(page, locale, file);
  await page.route("**/evidence", (route) => route.fulfill({ status: 502, json: {} }));
  const id = await makeDraft(page, locale);
  await expectSeen(page.getByRole("main").getByText(texts[locale].DraftEditor.evidence.unknown));
  return id;
}
