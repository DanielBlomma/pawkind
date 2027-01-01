import { expect, type Browser } from "@playwright/test";

import type { Account } from "../b19/accounts";
import type { Loc } from "../b19/login";
import { luna } from "../b12t-flow";
import { sendButton } from "../b22/send";
import { saveInApi } from "../b22/steps";
import { approveInQueue, openQueue } from "../b194t/queue";
import { signUpWith, type NewShelter } from "../b62/signup";
import { translationJob } from "../b66/db";
import { writeParts } from "../b66t/stub";
import { consoleErrors } from "../consoleErrors";

const parts = { story: "Luna is a calm cat.", need: "RM 1,500 pays for the surgery." };

/**
 * All of it in the browser: a new shelter signs up and types the age of a cat in the form. The moderator approves the
 * shelter and the campaign, with no console error on the two pages. It gives the id of the public campaign.
 */
export async function publishAge(browser: Browser, locale: Loc, shelter: NewShelter, account: Account, title: string, age: string) {
  const [member, moderator] = [await (await browser.newContext()).newPage(), await (await browser.newContext()).newPage()];
  const errors = [consoleErrors(member), consoleErrors(moderator)];
  await openQueue(moderator, account);
  await signUpWith(member, shelter, locale);
  await expect(member).toHaveURL(`/${locale}/shelters`);
  await approveInQueue(moderator, shelter.name);
  await member.reload();
  const id = await saveInApi(member, locale, { ...luna, age });
  await writeParts(member, locale, title, parts);
  await (await sendButton(member, locale)).click();
  await expect.poll(() => translationJob(id)[0]?.[0], { timeout: 30_000 }).toBe("succeeded");
  await approveInQueue(moderator, title, true);
  expect(errors.flatMap((found) => found())).toEqual([]);
  return id;
}
