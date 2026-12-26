import { useCallback, useRef, useState } from "react";

import { confirmCopy, keepCopy } from "../../lib/draftCopy";
import { sameParts, trimParts, type DraftParts } from "../../lib/draftParts";
import type { OwnCampaign, OwnResult } from "../../lib/ownCampaign";

/**
 * The newest campaign that the page knows from the answers of the API, and the last answer. The refs are for the next
 * request, which can start before React renders again. current is for the page.
 * The API has the text of each answer, so the copy of the tab is confirmed too. A sent campaign needs no copy.
 */
export function useNewestCampaign(own: OwnCampaign | undefined) {
  const newest = useRef(own);
  const answer = useRef<OwnResult>({ error: "unavailable" });
  const shown = useRef<DraftParts | null>(null);
  const [current, setCurrent] = useState(own);

  function know(result: OwnResult) {
    answer.current = result;
    if (!result.campaign) return;
    newest.current = result.campaign;
    setCurrent(result.campaign);
    shown.current = null;
    const { id, status, revision } = result.campaign;
    if (status === "draft") confirmCopy(id, revision.parts, revision.number);
    else keepCopy(id, null);
  }
  /** The fields show these parts in place of the text of the newest campaign: the AI draft. */
  const show = useCallback((parts: DraftParts) => void (shown.current = parts), []);
  /** True when the API has this text, and the shelter did not get another text in the fields after it. */
  const has = (parts: DraftParts) => {
    const saved = newest.current?.revision.parts;
    return !!saved && sameParts(parts, saved) && (!shown.current || sameParts(trimParts(shown.current), saved));
  };
  /** The error of the last answer, or none. */
  const lastError = () => ("error" in answer.current ? answer.current : null);
  return { newest, lastError, current, know, show, has };
}
