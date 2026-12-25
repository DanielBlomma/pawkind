import type { Locale } from "../../i18n/routing";
import type { StoredUpdate } from "../campaignUpdates";
import type { Cause } from "../demoTypes";
import type { DraftParts } from "../draftParts";
import type { NewCampaign } from "../newCampaignStore";

/** The status of a demo item: the shelter sends a draft, then the demo moderator publishes or rejects it. */
export const demoStatuses = ["draft", "waiting", "published", "rejected"] as const;
export type DemoStatus = (typeof demoStatuses)[number];

const hints = { draft: "draft", waiting: "waiting", published: "approved", rejected: "notApproved" } as const;

/** The message key of the status hint (Shelter.statusHint). A demo item names the demo moderator and promises nothing about donors. */
export const hintOf = (status: DemoStatus) => hints[status];

/** locale: the language of the sent text. reason and reasonLocale: why the demo moderator rejected it, and its language. */
export interface Review {
  status: DemoStatus;
  locale?: Locale;
  reason?: string;
  reasonLocale?: Locale;
}

/** createdAt: the ISO time when the shelter saved the facts and the evidence, in factsLocale. */
type DemoFacts = NewCampaign & { createdAt: string; factsLocale?: Locale };
/** parts: the text that the shelter sent. cause: the type of help that the demo moderator selected at the approval. */
export type DemoCampaign = DemoFacts & Review & { parts?: DraftParts; cause?: Cause };
export type DemoUpdate = StoredUpdate & Review;

/** All demo data of this browser (#3517). It never goes to the API. */
export interface DemoData {
  campaigns: DemoCampaign[];
  updates: DemoUpdate[];
}

export type DemoKind = keyof DemoData;
