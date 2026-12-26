import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../../b19/login";
import { label } from "../../b72/db/bot";
import { flaggedGroup } from "../../b72/db/queue";
import { expectSeen } from "../../donate/b21t/seen";

/** The headings of these sessions on the queue page, in the order of the page. The user sees each of them. */
export async function headingsOf(page: Page, locale: Loc, sessions: string[]) {
  await page.goto(`/${locale}/moderation`);
  const group = flaggedGroup(page, locale);
  await expect(group.getByRole("heading", { level: 2 })).toBeVisible();
  const names = sessions.map((session) => heading(locale, session));
  const found: string[] = [];
  for (const item of await group.getByRole("heading", { level: 3 }).all()) {
    const text = (await item.textContent()) ?? "";
    if (!names.includes(text)) continue;
    await expectSeen(item);
    found.push(text);
  }
  return found;
}

export const heading = (locale: Loc, session: string) =>
  texts[locale].Moderation.flagged.session.replace("{session}", label(session));

/** The item of the session on the queue page. */
export const itemOf = (page: Page, locale: Loc, session: string) =>
  flaggedGroup(page, locale)
    .locator("li")
    .filter({ has: page.getByRole("heading", { level: 3, name: heading(locale, session), exact: true }) });
