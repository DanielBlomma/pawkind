import { expect, type Page } from "@playwright/test";

import { makeMember } from "../b19/accounts";
import { openLogin, texts, type Loc } from "../b19/login";

/** Logs in with a moderator (default: a new account) on the login page, and waits for the review queue (B-26). */
export async function logInModerator(page: Page, locale: Loc = "en", account = makeMember(null)) {
  const form = await openLogin(page, locale);
  await form.email.fill(account.email);
  await form.password.fill(account.password);
  await form.submit.click();
  await expect(page).toHaveURL(`/${locale}/moderation`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(texts[locale].Moderation.title);
  return account;
}

/** The queue item with this heading. Its controls are enabled after the hydration (#2413). */
export function queueItem(page: Page, name: string) {
  const heading = page.getByRole("heading", { level: 3, name, exact: true });
  return page.getByRole("main").locator("li.moderation-item").filter({ has: heading });
}

/** The parts of a queue item: the reason field and the two buttons. */
export function decision(page: Page, name: string, locale: Loc = "en") {
  const t = texts[locale].Moderation;
  const item = queueItem(page, name);
  return {
    item,
    reason: item.getByLabel(t.reasonLabel),
    approve: item.getByRole("button", { name: t.approve, exact: true }),
    reject: item.getByRole("button", { name: t.reject, exact: true }),
  };
}

/** The lines of the audit history page: the texts of the dd elements of each line. */
export async function historyLines(page: Page) {
  const lines = await page.locator("ol.moderation-history > li").all();
  return Promise.all(lines.map((line) => line.locator("dd").allTextContents()));
}
