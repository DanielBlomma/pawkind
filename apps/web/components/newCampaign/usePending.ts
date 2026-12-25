import { useRef, useState } from "react";

import { keepPending, type DoneDraft, type PendingDraft } from "../../lib/pendingDraft";

/**
 * The create request of the form, in the page and in the tab. found: the request before a reload. locked: the API can have
 * its facts, so they do not change.
 */
export function usePending(shelterId: string, found: PendingDraft | null) {
  // A ref, because the next answer comes before React renders again.
  const pending = useRef(found);
  const [locked, setLocked] = useState(found !== null);

  /** False when the tab cannot keep it. Then only a request with a draft in the API stays in the page. */
  function keep(next: PendingDraft | DoneDraft | null) {
    const kept = keepPending(shelterId, next);
    if (next && "done" in next) return kept;
    if (kept || next?.id) {
      pending.current = next;
      setLocked(next !== null);
    }
    return kept;
  }
  return { pending, keep, locked };
}
