import { useLocale } from "next-intl";
import { useRef, useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { tabStore } from "./tabStore";
import type { DraftText } from "./useDraftText";

/**
 * Save and send of a campaign in the browser, each in one change of the store. Then the dashboard opens. A double click
 * counts once. On an error the store and the text do not change: the shelter can try again.
 */
export function useTabSave(campaign: EditorCampaign, text: DraftText) {
  const router = useRouter();
  const dashboard = useDashboard();
  // A ref, because two fast clicks come before React renders again. It stays set until the dashboard opens.
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<"save" | "send" | null>(null);
  const browser = tabStore(campaign, text, dashboard, useLocale() as Locale);

  async function run(action: "save" | "send", change: () => Promise<unknown>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    // A new alert for each failure, so that a screen reader announces a second failure too.
    setFailed(null);
    try {
      await change();
      router.push(dashboard.href);
    } catch {
      running.current = false;
      setBusy(false);
      setFailed(action);
    }
  }

  return { busy, failed, save: () => void run("save", browser.save), send: () => void run("send", browser.send) };
}
