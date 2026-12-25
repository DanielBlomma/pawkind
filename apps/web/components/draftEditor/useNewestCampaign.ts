import { useRef, useState } from "react";

import { confirmCopy } from "../../lib/draftCopy";
import type { OwnCampaign, OwnResult } from "../../lib/ownCampaign";

/**
 * The newest campaign that the page knows from the answers of the API, and the last answer. The refs are for the next
 * request, which can start before React renders again. current is for the page.
 * The API has the text of each answer, so the copy of the tab is confirmed too.
 */
export function useNewestCampaign(own: OwnCampaign | undefined) {
  const newest = useRef(own);
  const answer = useRef<OwnResult>({ error: "unavailable" });
  const [current, setCurrent] = useState(own);

  function know(result: OwnResult) {
    answer.current = result;
    if (!result.campaign) return;
    newest.current = result.campaign;
    setCurrent(result.campaign);
    const { id, revision } = result.campaign;
    confirmCopy(id, revision.parts, revision.number);
  }
  return { newest, answer, current, know };
}
