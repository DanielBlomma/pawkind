import { expect, type APIRequestContext, type Page } from "@playwright/test";

import type { Account } from "../../b19/accounts";
import { texts, type Loc } from "../../b19/login";
import { api } from "../../b26/db/campaigns";
import { sessionOf } from "../../b26/db/tester/records";
import { label } from "../../b72/db/bot";
import { flaggedGroup } from "../../b72/db/queue";

type Item = { session: string; first_at: string; last_at: string; events: number; reason: Record<Loc, string> };

/** The items of these sessions in GET /moderation/queue, in the order of the queue. The other sessions stay out. */
export async function flagsOf(request: APIRequestContext, moderator: Account, sessions: string[]): Promise<Item[]> {
  const answer = await request.get(`${api}/moderation/queue`, { headers: await sessionOf(moderator) });
  expect(answer.status()).toBe(200);
  const labels = sessions.map(label);
  return (await answer.json()).flagged_sessions.filter((item: Item) => labels.includes(item.session));
}

/** The headings of these sessions on the queue page, in the order of the page. */
export async function headingsOf(page: Page, locale: Loc, sessions: string[]) {
  await page.goto(`/${locale}/moderation`);
  const group = flaggedGroup(page, locale);
  await expect(group.getByRole("heading", { level: 2 })).toBeVisible();
  const all = await group.getByRole("heading", { level: 3 }).allTextContents();
  return all.filter((text) => sessions.some((session) => text === heading(locale, session)));
}

export const heading = (locale: Loc, session: string) =>
  texts[locale].Moderation.flagged.session.replace("{session}", label(session));

/** The item of the session on the queue page. */
export const itemOf = (page: Page, locale: Loc, session: string) =>
  flaggedGroup(page, locale)
    .locator("li")
    .filter({ has: page.getByRole("heading", { level: 3, name: heading(locale, session), exact: true }) });
