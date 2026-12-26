import { expect, type Page } from "@playwright/test";

import type { Account } from "../b19/accounts";
import { openLogin, texts } from "../b19/login";
import { decision } from "../b26/moderator";

/** The moderator logs in on the login page, and the review queue opens. */
export async function openQueue(moderator: Page, account: Account) {
  const form = await openLogin(moderator);
  await form.email.fill(account.email);
  await form.password.fill(account.password);
  await form.submit.click();
  await expect(moderator).toHaveURL("/en/moderation");
}

/** The moderator approves the shelter or the campaign with this name in the queue. A campaign needs a type of help. */
export async function approveInQueue(moderator: Page, name: string, campaign = false) {
  await moderator.reload();
  const { item, approve } = decision(moderator, name);
  if (campaign) await item.getByLabel(texts.en.Moderation.cause).selectOption("medical");
  await approve.click();
  await expect(moderator.locator(".moderation-result")).toContainText(name);
}
