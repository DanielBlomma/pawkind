import { useRef, useState } from "react";

import type { Needed, OwnCampaign, OwnError, OwnResult } from "../../lib/ownCampaign";

type Failure = { error: OwnError; missing?: Needed[] };

/** One action of the API at a time for a campaign, with the newest campaign that the page knows and the last error. */
export function useOwnCall(own: OwnCampaign | undefined) {
  // A ref, because two fast clicks come before React renders again.
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [current, setCurrent] = useState(own);
  const [failure, setFailure] = useState<Failure | null>(null);

  /**
   * Runs the action. After a success, next opens a new page, and the editor stays busy. On an error, the shelter can try
   * again.
   */
  async function run(action: () => Promise<OwnResult>, next: (campaign: OwnCampaign) => void) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setFailure(null);
    // A server action rejects when the browser cannot reach the web server.
    const result: OwnResult = await action().catch(() => ({ error: "unavailable" }));
    if (result.campaign) setCurrent(result.campaign);
    if (!("error" in result)) return next(result.campaign);
    setFailure(result);
    running.current = false;
    setBusy(false);
  }

  return { busy, current, setCurrent, error: failure?.error, missing: failure?.missing, run };
}
