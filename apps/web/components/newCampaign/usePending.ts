import { useRef } from "react";

import { keepPending, type PendingDraft } from "../../lib/pendingDraft";

/** The create request of the form, in the page and in the tab. found: the request before a reload. */
export function usePending(shelterId: string, found: PendingDraft | null) {
  // A ref, because the next answer comes before React renders again.
  const pending = useRef(found);

  /** False when the tab cannot keep it. Then only a request with a draft in the API stays in the page. */
  function keep(next: PendingDraft | null) {
    const kept = keepPending(shelterId, next);
    if (kept || next?.id) pending.current = next;
    return kept;
  }
  return { pending, keep };
}
