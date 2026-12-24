import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../../axeStates/users";
import type { Account } from "../../b19/accounts";
import { makeDraft, sentDraft } from "./drafts";
import { asModerator, post } from "./shelters";

/**
 * The moderator approves the new shelter. Then the shelter sets its place, and makes a draft, a campaign in review and
 * a campaign that the moderator rejects.
 */
export async function addCampaigns(session: APIRequestContext, shelter: string) {
  await asModerator((moderator) => post(moderator, `/moderation/shelters/${shelter}/approve`));
  const place = await session.put(`${api}/shelters/${shelter}/place`, { data: { place: "sabah" } });
  expect(place.ok()).toBe(true);
  const draft = await makeDraft(session, shelter);
  const review = await sentDraft(session, shelter);
  const rejected = await sentDraft(session, shelter);
  const reason = { reason: "No vet quote." };
  await asModerator((moderator) => post(moderator, `/moderation/campaigns/${rejected.id}/reject`, reason));
  return { draft, review, rejected };
}

export type Made = Account & { id: string; name: string } & Awaited<ReturnType<typeof addCampaigns>>;
