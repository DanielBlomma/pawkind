import { expect } from "@playwright/test";

import { api } from "../axeStates/users";
import { translationEnds } from "../b194/translate";
import { approveShelter, type Session, type Shelter } from "../b194/setup";
import { post } from "../donate/b138/shelters";
import { cases, type Case } from "./cases";
import { inReview } from "./inReview";
import { queueLabels } from "./modelApi";

type Made = Case & { id: string; title: string };

/** One public campaign for each case, in the sequence of the cases. queue: the labels in the queue before the approval. */
export async function addAges(member: Session, moderator: Session, shelter: Shelter) {
  expect([...cases.at(-1)!.age]).toHaveLength(50);
  await approveShelter(member, moderator, shelter);
  const campaigns: Made[] = [];
  for (const item of cases) campaigns.push({ ...item, id: await inReview(member, shelter.id, item), title: "" });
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
