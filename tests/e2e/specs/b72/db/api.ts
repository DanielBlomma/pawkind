import type { APIRequestContext } from "@playwright/test";

import { api } from "../../b26/db/campaigns";

/** The raised amount of the campaign in the API. */
export const raised = async (request: APIRequestContext, slug: string) =>
  (await (await request.get(`${api}/campaigns/${slug}`)).json()).raised as number;

/** The labels of the flagged sessions in GET /moderation/queue, with the session cookie of the moderator. */
export async function flaggedOf(request: APIRequestContext, headers: Record<string, string>): Promise<string[]> {
  const queue = await (await request.get(`${api}/moderation/queue`, { headers })).json();
  return queue.flagged_sessions.map((s: { session: string }) => s.session);
}
