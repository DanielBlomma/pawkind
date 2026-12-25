import { expect, type Browser, type Locator, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { queueItem } from "../b26/moderator";
import { moderator } from "../b83t/queue";

/** A new moderator opens the queue item of the campaign, checks it with check(item), then approves it as food help. */
export async function approveAsFood(browser: Browser, locale: Loc, title: string, check: (item: Locator, page: Page) => Promise<void>) {
  const t = texts[locale].Moderation;
  const mod = await moderator(browser, locale);
  const item = queueItem(mod.page, title);
  await check(item, mod.page);
  await item.getByLabel(t.cause).selectOption("food");
  await item.getByRole("button", { name: t.approve, exact: true }).click();
  await expect(mod.page.locator(".moderation-result")).toContainText(title);
  return mod;
}
