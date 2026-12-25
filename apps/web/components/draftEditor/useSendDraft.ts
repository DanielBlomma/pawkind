import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import { sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import type { DraftParts } from "../../lib/draftParts";
import { useDashboard } from "../DashboardContext";

/**
 * "Send to the moderator" of a demo draft: keeps the text in the demo store with the status Waiting for review, then
 * opens the dashboard. A double click sends once. A draft of the API uses OwnSend.
 */
export function useSendDraft(id: string, parts: DraftParts) {
  const router = useRouter();
  const dashboard = useDashboard();
  // A ref, because two fast clicks come before React renders again. It stays set until the dashboard opens.
  const sending = useRef(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [failed, setFailed] = useState(false);

  function send() {
    if (sending.current) return;
    sending.current = true;
    setSendingNow(true);
    try {
      sendDemoCampaign(id, parts);
    } catch {
      // Nothing is kept, so the shelter can try again.
      sending.current = false;
      setSendingNow(false);
      setFailed(true);
      return;
    }
    router.push(dashboard.href);
  }

  return { send, sendingNow, failed };
}
