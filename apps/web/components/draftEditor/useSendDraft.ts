import { useLocale } from "next-intl";
import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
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
  const locale = useLocale() as Locale;
  // A ref, because two fast clicks come before React renders again. It stays set until the dashboard opens.
  const sending = useRef(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [failed, setFailed] = useState(false);

  function send() {
    if (sending.current) return;
    sending.current = true;
    setSendingNow(true);
    // The dashboard opens only after the store keeps the campaign. On an error, nothing is kept: the shelter can try again.
    sendDemoCampaign(id, parts, locale).then(
      () => router.push(dashboard.href),
      () => {
        sending.current = false;
        setSendingNow(false);
        setFailed(true);
      },
    );
  }

  return { send, sendingNow, failed };
}
