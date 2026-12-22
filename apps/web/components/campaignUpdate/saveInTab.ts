import { saveUpdate, type StoredUpdate } from "../../lib/campaignUpdates";
import { localDate } from "../../lib/receipts";

/** The message key of a failed publication: the tab storage of the demo, or the API (B-32), or its rate limit (B-33). */
export type Failure = "publishError" | "publishApiError" | "publishTooMany";

/** The demo keeps the update in the tab (#2330), with the date of the publication, also after midnight. */
export function saveInTab(update: Omit<StoredUpdate, "id">): Failure | null {
  try {
    saveUpdate({ ...update, date: localDate(new Date()) });
    return null;
  } catch {
    return "publishError";
  }
}
