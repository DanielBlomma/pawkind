import { useLocale } from "next-intl";
import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { useDashboard } from "../DashboardContext";
import { keepInTab, saveInApi, type Draft, type SaveError } from "./saveDraftTo";

/** Saves the Draft. One Save makes one Draft, also after a double click. On an error, the form keeps its data. */
export function useSaveDraft() {
  const router = useRouter();
  const locale = useLocale() as Locale;
  const dashboard = useDashboard();
  // A ref, because two fast clicks come before React renders again. It stays set until the next page opens.
  const saving = useRef(false);
  const [savingNow, setSavingNow] = useState(false);
  const [failed, setFailed] = useState<SaveError | null>(null);

  async function save(draft: Draft) {
    if (saving.current) return;
    saving.current = true;
    setSavingNow(true);
    // A new alert for each failure, so that a screen reader announces a second failure too.
    setFailed(null);
    const result = dashboard.api ? await saveInApi(draft, dashboard, locale) : await keepInTab(draft, dashboard, locale);
    if ("href" in result) return router.push(result.href);
    saving.current = false;
    setSavingNow(false);
    setFailed(result.error);
  }

  return { save, savingNow, failed };
}
