import { useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import type { Needed, OwnError, OwnResult } from "../../lib/ownCampaign";
import { publishOwnRevision } from "../../lib/ownCampaignActions";
import { saveOwnPlace } from "../../lib/ownPlace";
import { useDashboard } from "../DashboardContext";
import type { KeepText } from "./useKeepText";
import { useOnce } from "./useOnce";

type Failure = { error: OwnError; missing?: Needed[] };

/**
 * Send of an API campaign (B-22, B-66). saveNow first keeps the text of the screen. A failed save sends nothing.
 * A newer revision shows its text (show).
 */
export function useOwnSend(api: KeepText, saveNow: () => Promise<boolean>, show: (parts: DraftParts) => void, place: string) {
  const router = useRouter();
  const { shelterId, href } = useDashboard();
  const { busy, once } = useOnce();
  const [failure, setFailure] = useState<Failure | null>(null);
  // The API has the place.
  const [placed, setPlaced] = useState(false);

  async function sendText(): Promise<OwnResult> {
    const kept = await saveNow();
    const campaign = api.newest.current;
    if (!kept || !campaign) return api.answer.current;
    if (place && !placed) {
      if (!(await saveOwnPlace(shelterId, place))) return { error: "unavailable" };
      setPlaced(true);
    }
    return publishOwnRevision(shelterId, campaign.id, campaign.revision.number);
  }

  async function send() {
    setFailure(null);
    const sent = await sendText().catch((): OwnResult => ({ error: "unavailable" }));
    api.know(sent);
    if (!("error" in sent)) return router.push(href), true;
    if (sent.error === "stale" && sent.campaign) show(sent.campaign.revision.parts);
    setFailure(sent);
    return false;
  }

  return { busy, placed, error: failure?.error, missing: failure?.missing, send: () => void once(send) };
}

export type OwnSend = ReturnType<typeof useOwnSend>;
