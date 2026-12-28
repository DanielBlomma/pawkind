import { expect, type Browser, type Page } from "@playwright/test";

import type { Account } from "../b19/accounts";
import { texts, type Loc } from "../b19/login";
import { editTitle } from "../b22/editor";
import { sendButton } from "../b22/send";
import { approvedShelter } from "../b22/steps";
import { saveAndOpen } from "../b22t/editor";
import { queueItem } from "../b26/moderator";
import type { TestShelter } from "./db/member";
import { translationJob } from "../b66/db";
import { fill } from "../b66/public";
import { moderator } from "../b83t/queue";
import { pdf } from "./api";
import { expectSaved, makeDraft, toStep2 } from "./steps";

/** A new approved shelter sends a campaign with this title and with pdf to the moderator. Gives the campaign id. */
export async function sentWithEvidence(page: Page, locale: Loc, shelter: TestShelter, title: string) {
  await approvedShelter(page, locale, shelter);
  await toStep2(page, locale, pdf);
  const id = await makeDraft(page, locale);
  await expectSaved(page, locale);
  await editTitle(page, title, locale);
  await saveAndOpen(page, title, locale);
  await (await sendButton(page, locale)).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  await expect.poll(() => translationJob(id), { timeout: 30_000 }).toEqual([["succeeded", "unavailable"]]);
  return id;
}

/** The moderator of the test on the review queue, with the item of the campaign and the link to its evidence file. */
export async function reviewOf(browser: Browser, locale: Loc, title: string, account: Account) {
  const mod = await moderator(browser, locale, account);
  const t = texts[locale].Moderation;
  const item = queueItem(mod.page, title);
  const name = fill(t.evidenceLink.replace(/<\/?n>/g, ""), { name: title, type: "PDF" });
  return { ...mod, t, item, link: item.getByRole("link", { name, exact: true }) };
}
