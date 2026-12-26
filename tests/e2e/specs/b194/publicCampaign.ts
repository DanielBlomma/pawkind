import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../axeStates/users";
import { sentDraft } from "../donate/b138/drafts";
import { post } from "../donate/b138/shelters";
import { translationEnds } from "./translate";

type Session = APIRequestContext;

/** A campaign that the moderator approves: the API gives it as public. The shelter wrote its text in English. */
export async function publicCampaign(member: Session, moderator: Session, shelter: string) {
  const { id } = await sentDraft(member, shelter);
  await translationEnds(id);
  await post(moderator, `/moderation/campaigns/${id}/approve`, { cause: "medical" });
  const answer = await member.get(`${api}/campaigns/${id}`);
  expect(answer.status()).toBe(200);
  const { name, animal, target } = await answer.json();
  return { id, title: name.en as string, animal: animal as { id: string; name: string }, target: target as number };
}
