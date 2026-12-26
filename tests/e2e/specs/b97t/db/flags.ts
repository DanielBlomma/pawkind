import { expect, type APIRequestContext } from "@playwright/test";

import type { Account } from "../../b19/accounts";
import type { Loc } from "../../b19/login";
import { api } from "../../b26/db/campaigns";
import { sessionOf } from "../../b26/db/tester/records";
import { label } from "../../b72/db/bot";

type Item = { session: string; first_at: string; last_at: string; events: number; reason: Record<Loc, string> };

/** The items of these sessions in GET /moderation/queue, in the order of the queue. The other sessions stay out. */
export async function flagsOf(request: APIRequestContext, moderator: Account, sessions: string[]): Promise<Item[]> {
  const answer = await request.get(`${api}/moderation/queue`, { headers: await sessionOf(moderator) });
  expect(answer.status()).toBe(200);
  const labels = sessions.map(label);
  return (await answer.json()).flagged_sessions.filter((item: Item) => labels.includes(item.session));
}
