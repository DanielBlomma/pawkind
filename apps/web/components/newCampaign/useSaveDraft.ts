import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import { saveNewCampaign, type NewCampaign } from "../../lib/newCampaignStore";
import { useDashboard } from "../DashboardContext";

/** Saves the Draft and opens the dashboard. One Save makes one Draft, also after a double click. */
export function useSaveDraft() {
  const router = useRouter();
  const dashboard = useDashboard();
  // A ref, because two fast clicks come before React renders again. It stays set until the dashboard opens.
  const saving = useRef(false);
  const [savingNow, setSavingNow] = useState(false);
  const [failed, setFailed] = useState(false);

  function save(draft: Omit<NewCampaign, "id">) {
    if (saving.current) return;
    saving.current = true;
    setSavingNow(true);
    try {
      saveNewCampaign(draft, dashboard.draftsKey);
    } catch {
      // The Draft is not kept, so the shelter can try Save again.
      saving.current = false;
      setSavingNow(false);
      setFailed(true);
      return;
    }
    router.push(dashboard.href);
  }

  return { save, savingNow, failed };
}
