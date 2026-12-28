import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../axeStates/users";
import type { Loc } from "../b19/login";
import { sentDraft } from "../donate/b138/drafts";
import { post } from "../donate/b138/shelters";
import { translationEnds } from "./translate";

type Session = APIRequestContext;
type Options = { locale?: Loc; cause?: string };

/** A campaign that the moderator approves: the API gives it as public. The shelter wrote its text in the locale. */
export async function publicCampaign(member: Session, moderator: Session, shelter: string, options: Options = {}) {
  const { locale = "en", cause = "medical" } = options;
  const { id } = await sentDraft(member, shelter, locale);
  await translationEnds(id);
  await post(moderator, `/moderation/campaigns/${id}/approve`, { cause });
  const answer = await member.get(`${api}/campaigns/${id}`);
  expect(answer.status()).toBe(200);
  const { name, animal, target } = await answer.json();
  return { id, title: name.en as string, animal: animal as { id: string; name: string }, target: target as number };
}
