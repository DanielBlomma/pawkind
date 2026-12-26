import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { cardOf, editTitle } from "../b22/editor";
import { sendButton } from "../b22/send";
import { approvedShelter, saveInApi } from "../b22/steps";
import { saveAndOpen } from "../b22t/editor";
import { translationJob } from "./db";

/** A new approved shelter without a place saves a campaign with its photo, and saves the title. The editor is open. */
export async function draftWithTitle(page: Page, locale: Loc, title: string) {
  await approvedShelter(page, locale);
  const id = await saveInApi(page, locale);
  await editTitle(page, title, locale);
  await saveAndOpen(page, title, locale);
  return id;
}

/** From the editor: the place, Send to the moderator, the dashboard with In review, and the end of the job. */
export async function send(page: Page, locale: Loc, title: string, id: string) {
  await (await sendButton(page, locale)).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  await expect(cardOf(page, title)).toContainText(texts[locale].Shelter.status.inReview);
  // The e2e worker has no model key, so the translation fails at once ("unavailable").
  await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", "unavailable"]]);
}
