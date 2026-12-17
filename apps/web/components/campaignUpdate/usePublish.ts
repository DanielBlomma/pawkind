import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import { saveUpdate, type StoredUpdate } from "../../lib/campaignUpdates";
import { localDate } from "../../lib/receipts";

/** Saves the approved update and opens its campaign page. One click publishes one update, also after a double click. */
export function usePublish() {
  const router = useRouter();
  // A ref, because two fast clicks come before React renders again. It stays set until the campaign page opens.
  const publishing = useRef(false);
  const [publishingNow, setPublishingNow] = useState(false);
  const [failed, setFailed] = useState(false);

  function publish(update: Omit<StoredUpdate, "id">) {
    if (publishing.current) return;
    publishing.current = true;
    setPublishingNow(true);
    try {
      // The date of the publication, also when the shelter publishes after midnight.
      saveUpdate({ ...update, date: localDate(new Date()) });
    } catch {
      // The update is not kept, so the shelter can try again.
      publishing.current = false;
      setPublishingNow(false);
      setFailed(true);
      return;
    }
    router.push(`/campaigns/${update.campaignId}#updates`);
  }

  return { publish, publishingNow, failed };
}
