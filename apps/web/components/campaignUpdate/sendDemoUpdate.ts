import type { Locale } from "../../i18n/routing";
import type { StoredUpdate } from "../../lib/campaignUpdates";
import { addDemoUpdate } from "../../lib/demo/demoActions";
import { localDate } from "../../lib/receipts";

/** The message key of a failed send: the demo store, or the API (B-32), or its rate limit (B-33). */
export type Failure = "publishError" | "publishApiError" | "publishTooMany";

/** The demo sends the update to the demo store (#3517), with the date of the send and the language of the page. */
export function sendDemoUpdate(update: Omit<StoredUpdate, "id">, locale: Locale): Promise<Failure | null> {
  return addDemoUpdate({ ...update, date: localDate(new Date()) }, locale).then(
    () => null,
    () => "publishError",
  );
}
