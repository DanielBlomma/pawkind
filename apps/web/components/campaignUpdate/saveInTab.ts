import { saveUpdate, type StoredUpdate } from "../../lib/campaignUpdates";
import type { OwnUpdateResult } from "../../lib/ownUpdateActions";
import { localDate } from "../../lib/receipts";

/** The message key of a failed publication: the tab storage of the demo, or the API (B-32), or its rate limit (B-33). */
export type Failure = "publishError" | "publishApiError" | "publishTooMany";

/** The failure of an API result, or null for "ok". */
export const apiFailure = (result: OwnUpdateResult): Failure | null =>
  result === "ok" ? null : result === "tooMany" ? "publishTooMany" : "publishApiError";

/** The demo keeps the update in the tab (#2330), with the date of the publication, also after midnight. */
export function saveInTab(update: Omit<StoredUpdate, "id">): Failure | null {
  try {
    saveUpdate({ ...update, date: localDate(new Date()) });
    return null;
  } catch {
    return "publishError";
  }
}
