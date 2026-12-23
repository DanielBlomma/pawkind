import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import { publishNewCampaign } from "../../lib/publishCampaign";
import { useDashboard } from "../DashboardContext";

/**
 * Approve and publish of a demo draft: keeps the text and the status in the tab, then opens the dashboard. A double
 * click publishes once. A draft of the API uses "Send to the moderator" (OwnSend).
 */
export function usePublishDraft(id: string, parts: DraftParts) {
  const router = useRouter();
  const dashboard = useDashboard();
  // A ref, because two fast clicks come before React renders again. It stays set until the dashboard opens.
  const publishing = useRef(false);
  const [publishingNow, setPublishingNow] = useState(false);
  const [failed, setFailed] = useState(false);

  function publish() {
    if (publishing.current) return;
    publishing.current = true;
    setPublishingNow(true);
    try {
      publishNewCampaign(id, parts, dashboard.draftsKey);
    } catch {
      // Nothing is kept, so the shelter can try again.
      publishing.current = false;
      setPublishingNow(false);
      setFailed(true);
      return;
    }
    router.push(dashboard.href);
  }

  return { publish, publishingNow, failed };
}
