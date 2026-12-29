import { expect, type APIRequestContext } from "@playwright/test";

import { api } from "../axeStates/users";
import { addPhoto } from "../b32t/photo";
import { translationEnds } from "../b194/translate";
import { post } from "../donate/b138/shelters";

export type Campaign = { id: string; title: string };

async function card(session: APIRequestContext, id: string) {
  const answer = await session.get(`${api}/campaigns/${id}`);
  expect(answer.status()).toBe(200);
  return answer.json();
}

/** A public campaign that the shelter of the campaign `like` wrote in Malay. It has no English translation. */
export async function malayCampaign(member: APIRequestContext, moderator: APIRequestContext, like: string): Promise<Campaign> {
  const campaigns = `/shelters/${(await card(member, like)).shelter.id}/campaigns`;
  const evidence = { name: "vet.pdf", type: "application/pdf" };
  const facts = { animal_name: `Manja ${Date.now()}`, species: "cat", care_need: "Pembedahan mata", target: 300, evidence };
  const { id } = await post(member, campaigns, { locale: "ms", facts });
  await addPhoto(member, `${api}${campaigns}/${id}`, {});
  await post(member, `${campaigns}/${id}/publish`, { revision: 1 });
  await translationEnds(id);
  await post(moderator, `/moderation/campaigns/${id}/approve`, { cause: "medical" });
  const { name, original_locale, translated } = await card(member, id);
  expect({ original_locale, translated, en: name.en }).toEqual({ original_locale: "ms", translated: false, en: name.ms });
  return { id, title: name.ms };
}
