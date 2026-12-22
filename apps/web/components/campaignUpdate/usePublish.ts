import { useLocale } from "next-intl";
import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import type { StoredUpdate } from "../../lib/campaignUpdates";
import { publishOwnUpdate } from "../../lib/ownUpdateActions";
import { useDashboard } from "../DashboardContext";
import { saveInTab, type Failure } from "./saveInTab";

/**
 * Publishes the approved update and opens its campaign page. An approved own shelter sends it to the API (B-32); the
 * demo keeps it in the tab. One click publishes one update, also after a double click.
 */
export function usePublish() {
  const router = useRouter();
  const { api, shelterId } = useDashboard();
  const locale = useLocale() as Locale;
  // A ref, because two fast clicks come before React renders again. It stays set until the campaign page opens.
  const publishing = useRef(false);
  const [publishingNow, setPublishingNow] = useState(false);
  const [failed, setFailed] = useState<Failure | null>(null);

  function done(failure: Failure | null, campaignId: string) {
    if (!failure) return router.push(`/campaigns/${campaignId}#updates`);
    // Nothing is kept, so the shelter can try again.
    publishing.current = false;
    setPublishingNow(false);
    setFailed(failure);
  }

  function publish(update: Omit<StoredUpdate, "id">) {
    if (publishing.current) return;
    publishing.current = true;
    setPublishingNow(true);
    setFailed(null); // A new alert for each failure (B-33).
    if (!api) return done(saveInTab(update), update.campaignId);
    // A failed request of the server action (no network) also shows the error.
    void publishOwnUpdate(shelterId, update.campaignId, locale, update.text).then(
      (r) => done(r === "ok" ? null : r === "tooMany" ? "publishTooMany" : "publishApiError", update.campaignId),
      () => done("publishApiError", update.campaignId),
    );
  }

  return { publish, publishingNow, failed };
}
