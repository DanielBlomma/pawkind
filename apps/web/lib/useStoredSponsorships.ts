import { useSyncExternalStore } from "react";

import { readStoredSponsorships } from "./sponsorship";

// Only this tab writes the sponsorships, before it opens a sponsor page. So the pages do not subscribe to changes.
const subscribe = () => () => {};
// The server has no sponsorships.
const notRead = () => undefined;

/** The stored sponsorships text, null without storage, or undefined until the browser reads the storage. */
export function useStoredSponsorships(): string | null | undefined {
  return useSyncExternalStore(subscribe, readStoredSponsorships, notRead);
}
