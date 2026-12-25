import { useEffect, useState } from "react";

import { newerCopy } from "../../lib/draftCopy";
import type { DraftParts } from "../../lib/draftParts";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { waitForDraft } from "../../lib/waitForDraft";
import { useDashboard } from "../DashboardContext";

/** The draft that the editor shows. none: the saved text of the shelter (a revision after the first). */
export type DraftSource = "waiting" | "ai" | "template" | "error" | "tooMany" | "none";

/** story: of the AI draft. */
export type AiText = { source: DraftSource; story?: string };

/**
 * The AI draft of a new campaign of the API (B-28): only for a draft that the shelter did not save yet (revision 1).
 * The fields wait until the draft is ready, so that the AI text never replaces an edit, also an edit that only the tab
 * keeps (lib/draftCopy.ts). The AI draft goes into the fields (show); the template draft
 * is revision 1. A draft of the tab is always the template.
 */
export function useAiDraft(own: OwnCampaign | undefined, show: (parts: DraftParts) => void): AiText {
  const { shelterId } = useDashboard();
  const ask = own?.status === "draft" && own.revision.number === 1 ? own.id : null;
  const [source, setSource] = useState<DraftSource>(ask ? "waiting" : own ? "none" : "template");
  const [story, setStory] = useState<string>();
  useEffect(() => {
    if (!ask) return;
    let stopped = false;
    void waitForDraft(shelterId, ask, () => stopped).then((draft) => {
      if (stopped) return;
      if (typeof draft === "object") setStory(draft?.parts?.story);
      if (newerCopy(ask, 1)) return setSource("none");
      if (draft === "tooMany" || !draft) return setSource(draft ?? "error");
      if (draft.state === "ai_ready" && draft.parts) show(draft.parts);
      setSource(draft.state === "ai_ready" ? "ai" : "template");
    });
    return () => {
      stopped = true;
    };
  }, [ask, shelterId, show]);
  return { source, story };
}
