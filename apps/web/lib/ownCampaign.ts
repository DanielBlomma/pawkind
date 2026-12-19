import type { Locale } from "../i18n/routing";
import type { DraftParts } from "./draftParts";
import type { NewCampaignSpecies } from "./newCampaign";

/** The source facts of a campaign in the API (services/api/app/shelter_campaigns/schemas.py). target is in MYR. */
export interface OwnFacts {
  animal_name: string;
  species: NewCampaignSpecies;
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

/** "stale": a newer revision exists. "refused": the API does not accept the change. "unavailable": no answer. */
export type OwnError = "unavailable" | "refused" | "stale";
export type OwnResult = { campaign: OwnCampaign } | { error: OwnError; campaign?: OwnCampaign };

export const ownPath = (shelterId: string, id?: string) =>
  `/shelters/${encodeURIComponent(shelterId)}/campaigns${id ? `/${encodeURIComponent(id)}` : ""}`;
