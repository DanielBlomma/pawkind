import { expect } from "@playwright/test";

import { api } from "../../axeStates/users";
import { makeDraft, sentDraft } from "./drafts";
import { moderatorSession, newShelter, post } from "./shelters";

/**
 * A new shelter that the moderator approved, with its place, a draft, a campaign in review and a campaign that the
 * moderator rejected. Give its id to dropShelter at the end.
 */
export async function shelterWithCampaigns() {
  const { session, ...shelter } = await newShelter();
  const moderator = await moderatorSession();
  await post(moderator, `/moderation/shelters/${shelter.id}/approve`);
  const place = await session.put(`${api}/shelters/${shelter.id}/place`, { data: { place: "sabah" } });
  expect(place.ok()).toBe(true);
  const draft = await makeDraft(session, shelter.id);
  const review = await sentDraft(session, shelter.id);
  const rejected = await sentDraft(session, shelter.id);
  await post(moderator, `/moderation/campaigns/${rejected.id}/reject`, { reason: "No vet quote." });
  await Promise.all([session.dispose(), moderator.dispose()]);
  return { ...shelter, draft, review, rejected };
}

export type Made = Awaited<ReturnType<typeof shelterWithCampaigns>>;
