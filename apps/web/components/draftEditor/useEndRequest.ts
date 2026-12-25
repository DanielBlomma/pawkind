import { useEffect } from "react";

import { keepPending, readPending } from "../../lib/pendingDraft";

/** The page shows this draft of the API with its photo, so the form of the new campaign has nothing to do again (B-180). */
export function useEndRequest(shelterId: string, id: string | undefined) {
  useEffect(() => {
    const pending = readPending(shelterId);
    if (pending && "done" in pending && pending.done === id) keepPending(shelterId, null);
  }, [shelterId, id]);
}
