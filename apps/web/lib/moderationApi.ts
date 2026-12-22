import { apiGet } from "./apiGet";
import type { HistoryEntry } from "./historyEntry";
import type { Kind, Queue } from "./moderation";
import { sessionHeaders } from "./session";

/** The review queue with the session of the moderator, or null when the API does not answer or refuses. */
export async function fetchQueue(): Promise<Queue | null> {
  const queue = await apiGet<Queue>("/moderation/queue", await sessionHeaders());
  return queue === "not-found" ? null : queue;
}

/** The audit history of one shelter or campaign, newest first. "not-found" for an unknown id, null on an error. */
export async function fetchHistory(kind: Kind, id: string): Promise<HistoryEntry[] | "not-found" | null> {
  const path = `/moderation/${kind}s/${encodeURIComponent(id)}/history`;
  const history = await apiGet<HistoryEntry[]>(path, await sessionHeaders());
  // The API gives the oldest first.
  return Array.isArray(history) ? [...history].reverse() : history;
}
