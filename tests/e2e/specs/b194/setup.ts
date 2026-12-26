import { expect, type APIRequestContext } from "@playwright/test";

import { api, signUpShelter } from "../axeStates/users";
import { makeDraft, sentDraft } from "../donate/b138/drafts";
import { post } from "../donate/b138/shelters";
import { publicCampaign } from "./publicCampaign";
import { translate } from "./translate";

export type Shelter = Awaited<ReturnType<typeof signUpShelter>>;
export type Session = APIRequestContext;

/** The moderator approves the shelter, and the member gives its place. */
export async function approveShelter(member: Session, moderator: Session, shelter: Shelter) {
  await post(moderator, `/moderation/shelters/${shelter.id}/approve`);
  const place = await member.put(`${api}/shelters/${shelter.id}/place`, { data: { place: "sabah" } });
  expect(place.ok()).toBe(true);
}

/** A new approved shelter with two public campaigns, a draft, a campaign in review and a rejected campaign. */
export async function addCampaigns(member: Session, moderator: Session, shelter: Shelter) {
  await approveShelter(member, moderator, shelter);
  const draft = await makeDraft(member, shelter.id);
  const review = await sentDraft(member, shelter.id);
  const rejected = await sentDraft(member, shelter.id);
  await post(moderator, `/moderation/campaigns/${rejected.id}/reject`, { reason: "No vet quote." });
  const original = await publicCampaign(member, moderator, shelter.id);
  const translated = await publicCampaign(member, moderator, shelter.id);
  return {
    shelter: shelter.name,
    /** A public campaign with no translation, and one with a Malay title (the title of the Malay pages). */
    campaign: original,
    translated: { ...translated, title: translate(translated) },
    notPublic: { draft: draft.id, "in review": review.id, rejected: rejected.id },
  };
}

export type Member = Awaited<ReturnType<typeof addCampaigns>>;
