import { useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { OwnCampaign, OwnResult } from "../../lib/ownCampaign";
import { publishOwnRevision } from "../../lib/ownCampaignActions";
import { saveOwnPlace } from "../../lib/ownPlace";
import { useDashboard } from "../DashboardContext";
import type { SetEdits } from "./useDraftText";
import { useOwnCall } from "./useOwnCall";

type Keep = (current: OwnCampaign | undefined) => Promise<OwnResult>;

/** Save and Send of a campaign in the API (B-22, B-66). Both first keep the text of the screen (useKeepText). */
export function useOwnSave(own: OwnCampaign | undefined, keepText: Keep, place: string, setEdits: SetEdits) {
  const router = useRouter();
  const { shelterId, href } = useDashboard();
  const { current, setCurrent, run, ...state } = useOwnCall(own);
  // The place that the API confirmed: the field hides, and the next send does not save it again.
  const [placed, setPlaced] = useState(false);

  /** Keeps the text, then the place, then sends the revision of this text. A newer revision shows its text. */
  async function sendText(): Promise<OwnResult> {
    const saved = await keepText(current);
    if ("error" in saved) return saved;
    setCurrent(saved.campaign);
    if (place && !placed) {
      if (!(await saveOwnPlace(shelterId, place))) return { error: "unavailable" };
      setPlaced(true);
    }
    const sent = await publishOwnRevision(shelterId, saved.campaign.id, saved.campaign.revision.number);
    if ("error" in sent && sent.campaign) setEdits(sent.campaign.revision.parts);
    return sent;
  }

  return {
    ...state,
    placed,
    id: current?.id,
    /** addressOf: the page to open after the save. */
    save: (addressOf: (id: string) => string) => run(() => keepText(current), ({ id }) => router.push(addressOf(id))),
    send: () => run(sendText, () => router.push(href)),
  };
}

export type OwnSave = ReturnType<typeof useOwnSave>;
