import { useRef, useState } from "react";

import type { OwnCampaign, OwnError, OwnResult } from "../../lib/ownCampaign";

/** One API call at a time for a campaign, with the newest campaign that the page knows and the last error. */
export function useOwnCall(own: OwnCampaign | undefined) {
  // A ref, because two fast clicks come before React renders again.
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState(own);
  const [error, setError] = useState<OwnError | null>(null);

  /** null when a call runs already. The page stays busy until release. */
  async function call(action: () => Promise<OwnResult>) {
    if (busyRef.current) return null;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    // A server action rejects when the browser cannot reach the web server.
    const result: OwnResult = await action().catch(() => ({ error: "unavailable" }));
    if (result.campaign) setCurrent(result.campaign);
    return result;
  }

  function release(next: OwnError | null) {
    busyRef.current = false;
    setBusy(false);
    setError(next);
  }

  return { busy, current, error, call, release, clear: () => setError(null) };
}
