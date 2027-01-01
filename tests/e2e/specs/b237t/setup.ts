import { expect } from "@playwright/test";

import { api } from "../axeStates/users";
import { addPhoto } from "../b32t/photo";
import { translationEnds } from "../b194/translate";
import { approveShelter, type Session, type Shelter } from "../b194/setup";
import { post } from "../donate/b138/shelters";
import { cases, nameOf, type Case } from "./cases";
import { queueLabels } from "./modelApi";

export type Made = Case & { id: string; title: string };

/** A campaign in review with the age text of the case, as the form sends it. */
async function inReview(member: Session, shelter: string, item: Case): Promise<Made> {
  const evidence = { name: "vet.pdf", type: "application/pdf" };
  const facts = { animal_name: nameOf(item), species: item.species, care_need: "Eye surgery", target: 300, evidence };
  const body = { locale: "en", facts: item.age ? { ...facts, age: item.age } : facts };
  const { id } = await post(member, `/shelters/${shelter}/campaigns`, body);
  await addPhoto(member, `${api}/shelters/${shelter}/campaigns/${id}`, {});
  await post(member, `/shelters/${shelter}/campaigns/${id}/publish`, { revision: 1 });
  return { ...item, id, title: "" };
}

/** One public campaign for each case, in the sequence of the cases. queue: the labels in the queue before the approval. */
export async function addAges(member: Session, moderator: Session, shelter: Shelter) {
  expect([...cases.at(-1)!.age]).toHaveLength(50);
  await approveShelter(member, moderator, shelter);
  const campaigns: Made[] = [];
  for (const item of cases) campaigns.push(await inReview(member, shelter.id, item));
  for (const { id } of campaigns) await translationEnds(id);
  const queue = await queueLabels(moderator);
  for (const campaign of campaigns) {
    await post(moderator, `/moderation/campaigns/${campaign.id}/approve`, { cause: "medical" });
    const answer = await member.get(`${api}/campaigns/${campaign.id}`);
    expect(answer.status(), campaign.age).toBe(200);
    campaign.title = (await answer.json()).name.en;
  }
  return { campaigns, queue };
}
