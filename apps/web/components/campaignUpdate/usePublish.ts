import { useLocale } from "next-intl";
import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import type { StoredUpdate } from "../../lib/campaignUpdates";
import { publishOwnUpdate } from "../../lib/ownUpdateActions";
import { useDashboard } from "../DashboardContext";
import { sendDemoUpdate, type Failure } from "./sendDemoUpdate";

/**
 * An approved own shelter publishes the update in the API (B-32), then its campaign page opens. The demo sends it to
 * the demo moderator, then the dashboard opens. A double click sends once.
 */
export function usePublish() {
  const router = useRouter();
  const { api, shelterId, href } = useDashboard();
  const locale = useLocale() as Locale;
  // A ref, because two fast clicks come before React renders again. It stays set until the next page opens.
  const publishing = useRef(false);
  const [publishingNow, setPublishingNow] = useState(false);
  const [failed, setFailed] = useState<Failure | null>(null);

  function done(failure: Failure | null, next: string) {
    if (!failure) return router.push(next);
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
    if (!api) return done(sendDemoUpdate(update), href);
    // A failed request of the server action (no network) also shows the error.
    const page = `/campaigns/${update.campaignId}#updates`;
    void publishOwnUpdate(shelterId, update.campaignId, locale, update.text).then(
      (r) => done(r === "ok" ? null : r === "tooMany" ? "publishTooMany" : "publishApiError", page),
      () => done("publishApiError", page),
    );
  }

  return { publish, publishingNow, failed };
}
