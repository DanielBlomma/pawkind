import type { DraftParts } from "../draftParts";
import { isStoredUpdate, type StoredUpdate } from "../campaignUpdates";
import { isNewCampaign, type NewCampaign } from "../newCampaignStore";

/** The status of a demo item: the shelter sends a draft, then the demo moderator publishes or rejects it. */
export const demoStatuses = ["draft", "waiting", "published", "rejected"] as const;
export type DemoStatus = (typeof demoStatuses)[number];

/** reason: the text of the demo moderator for a rejected item. */
interface Review {
  status: DemoStatus;
  reason?: string;
}

/** parts: the text that the shelter sent. */
export type DemoCampaign = NewCampaign & Review & { parts?: DraftParts };
export type DemoUpdate = StoredUpdate & Review;

/** All demo data of this browser (#3517). It never goes to the API. */
export interface DemoData {
  campaigns: DemoCampaign[];
  updates: DemoUpdate[];
}

export type DemoKind = keyof DemoData;

function isReview(value: unknown): boolean {
  const item = value as Review;
  const reason = item.reason === undefined || typeof item.reason === "string";
  return demoStatuses.includes(item.status) && reason;
}

const isDemoCampaign = (value: unknown): value is DemoCampaign => isNewCampaign(value) && isReview(value);
const isDemoUpdate = (value: unknown): value is DemoUpdate => isStoredUpdate(value) && isReview(value);

const listOf = <T>(value: unknown, check: (item: unknown) => item is T): T[] =>
  Array.isArray(value) ? value.filter(check) : [];

/** The demo data of the stored text. Text that is not demo data gives empty lists. */
export function parseDemo(text: string | null | undefined): DemoData {
  if (!text) return { campaigns: [], updates: [] };
  try {
    const value = JSON.parse(text) as Partial<DemoData> | null;
    return { campaigns: listOf(value?.campaigns, isDemoCampaign), updates: listOf(value?.updates, isDemoUpdate) };
  } catch {
    return { campaigns: [], updates: [] };
  }
}
