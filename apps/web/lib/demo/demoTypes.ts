import type { Locale } from "../../i18n/routing";
import type { StoredUpdate } from "../campaignUpdates";
import type { DraftParts } from "../draftParts";
import type { NewCampaign } from "../newCampaignStore";

/** The status of a demo item: the shelter sends a draft, then the demo moderator publishes or rejects it. */
export const demoStatuses = ["draft", "waiting", "published", "rejected"] as const;
export type DemoStatus = (typeof demoStatuses)[number];

/** locale: the language of the sent text. reason and reasonLocale: why the demo moderator rejected it, and its language. */
export interface Review {
  status: DemoStatus;
  locale?: Locale;
  reason?: string;
  reasonLocale?: Locale;
}

/** parts: the text that the shelter sent. factsLocale: the page language when the shelter saved the facts. */
export type DemoCampaign = NewCampaign & Review & { parts?: DraftParts; factsLocale?: Locale };
export type DemoUpdate = StoredUpdate & Review;

/** All demo data of this browser (#3517). It never goes to the API. */
export interface DemoData {
  campaigns: DemoCampaign[];
  updates: DemoUpdate[];
}

export type DemoKind = keyof DemoData;
