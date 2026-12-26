import { expect, type Browser } from "@playwright/test";

import type { Account } from "../b19/accounts";
import { texts } from "../b19/login";
import { cardOf } from "../b22/editor";
import { sendButton } from "../b22/send";
import { saveInApi } from "../b22/steps";
import { signUpWith, type NewShelter } from "../b62/signup";
import { translationJob } from "../b66/db";
import { writeParts } from "../b66t/stub";
import { approveInQueue, openQueue } from "./queue";

/**
 * All of it in the browser: a new shelter signs up, and the moderator approves it. The member sends a new campaign with
 * a photo, the translation job ends, and the moderator approves it. It gives the id of the public campaign.
 */
export async function publishAsMember(browser: Browser, shelter: NewShelter, account: Account, title: string) {
  const [member, moderator] = [await (await browser.newContext()).newPage(), await (await browser.newContext()).newPage()];
  await openQueue(moderator, account);
  await signUpWith(member, shelter);
  await expect(member).toHaveURL("/en/shelters");
  await approveInQueue(moderator, shelter.name);
  await member.reload();

  const id = await saveInApi(member);
  await writeParts(member, "en", title);
  await (await sendButton(member)).click();
  await expect(cardOf(member, title)).toContainText(texts.en.Shelter.status.inReview);
  // The job also ends when the stub or the fact check gives no translation, as for a title of many words.
  await expect.poll(() => translationJob(id)[0]?.[0], { timeout: 30_000 }).toBe("succeeded");
  await approveInQueue(moderator, title, true);
  return id;
}
