import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { DraftParts } from "../../lib/draftParts";
import { publishNewCampaign } from "../../lib/publishCampaign";
import { useDashboard } from "../DashboardContext";

/** A draft of the API: Approve and publish sends the revision of the preview (B-22, useOwnSync). */
export type OwnPublish = { publish: () => Promise<boolean>; busy: boolean };

/**
 * Approve and publish of a demo draft: keeps the text and the status in the tab, then opens the dashboard. A double
 * click publishes once. With own, the button uses the publish of the API, and the dashboard opens after it.
 */
export function usePublishDraft(id: string, parts: DraftParts, own?: OwnPublish) {
  const router = useRouter();
  const dashboard = useDashboard();
  // A ref, because two fast clicks come before React renders again. It stays set until the dashboard opens.
  const publishing = useRef(false);
  const [publishingNow, setPublishingNow] = useState(false);
  const [failed, setFailed] = useState(false);

  function publishInTab() {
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

  async function publishInApi(publish: () => Promise<boolean>) {
    if (await publish()) router.push(dashboard.href);
  }

  if (own) return { publish: () => publishInApi(own.publish), publishingNow: own.busy, failed: false };
  return { publish: publishInTab, publishingNow, failed };
}
