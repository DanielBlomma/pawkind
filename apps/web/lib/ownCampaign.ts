import type { Locale } from "../i18n/routing";
import type { DraftParts } from "./draftParts";
import type { StoredSpecies } from "./campaignSpecies";

/** The source facts of a campaign in the API (services/api/app/shelter_campaigns/schemas.py). target is in MYR. */
export interface OwnFacts {
  animal_name: string;
  species: StoredSpecies;
  age: string;
  care_need: string;
  target: number;
  evidence: { name: string; type: string };
}

/** A campaign of an approved own shelter in the API (B-22), with its newest revision. */
export interface OwnCampaign {
  id: string;
  status: "draft" | "in_review" | "published" | "rejected";
  created_at: string;
  locale: Locale;
  facts: OwnFacts;
  revision: { number: number; parts: DraftParts; created_at: string };
}

/**
 * "stale": a newer revision exists. "refused": the API does not accept the change. "unavailable": no answer.
 * "tooMany": the rate limit (429, B-33). "incomplete": the send needs the parts of missing (B-66).
 */
export type OwnError = "unavailable" | "refused" | "stale" | "tooMany" | "incomplete";
/** A part that a campaign needs before it goes to the moderator, in the order of the API (B-66). */
export type Needed = "story" | "place" | "photo";
export type OwnResult = { campaign: OwnCampaign } | { error: OwnError; campaign?: OwnCampaign; missing?: Needed[] };

export const ownPath = (shelterId: string, id?: string) =>
  `/shelters/${encodeURIComponent(shelterId)}/campaigns${id ? `/${encodeURIComponent(id)}` : ""}`;
