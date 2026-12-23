import { useState } from "react";

import type { DraftParts } from "../../lib/draftParts";
import type { Needed } from "../../lib/ownCampaign";
import { publishOwnRevision } from "../../lib/ownCampaignActions";
import { saveOwnPlace } from "../../lib/ownPlace";
import { useDashboard } from "../DashboardContext";
import type { useOwnCall } from "./useOwnCall";

/**
 * "Send to the moderator" of a campaign of the API (B-22, B-66): first the place, when the shelter selects one, then the
 * send of the revision of the preview. missing: the parts that the API asks for after a refused send.
 */
export function useOwnSend({ current, call, release }: ReturnType<typeof useOwnCall>, setParts: (parts: DraftParts) => void) {
  const { shelterId } = useDashboard();
  const [missing, setMissing] = useState<Needed[]>([]);
  // The place that the API confirmed: the field hides, and the next send does not save it again.
  const [placed, setPlaced] = useState(false);

  /** True after the send: the page stays busy until the dashboard opens. */
  async function publish(place?: string) {
    if (!current) return false;
    setMissing([]);
    const result = await call(async () => {
      if (place && !placed) {
        if (!(await saveOwnPlace(shelterId, place))) return { error: "unavailable" as const };
        setPlaced(true);
      }
      return publishOwnRevision(shelterId, current.id, current.revision.number);
    });
    if (!result) return false;
    if (!("error" in result)) return true;
    if (result.campaign) setParts(result.campaign.revision.parts);
    setMissing(result.missing ?? []);
    release(result.error);
    return false;
  }

  return { missing, placed, publish };
}
