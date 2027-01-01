import { useLocale } from "next-intl";
import { useState } from "react";

import { useRouter } from "../../i18n/navigation";
import type { Locale } from "../../i18n/routing";
import { confirmCopy } from "../../lib/draftCopy";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { tabStore } from "./tabStore";
import type { TextQueue } from "./textQueue";
import { useAutoSave } from "./useAutoSave";
import { useDraftAddress } from "./useDraftAddress";
import type { DraftText } from "./useDraftText";
import { useOnce } from "./useOnce";

/**
 * The automatic save and the send of a campaign in the browser. isNew: step 3 of a new campaign. The
 * page gets its address when a reload can open it.
 */
export function useTabSave(campaign: EditorCampaign, text: DraftText, queue: TextQueue, isNew: boolean) {
  const router = useRouter();
  const dashboard = useDashboard();
  const browser = tabStore(campaign, isNew, dashboard, useLocale() as Locale);
  const { busy, once } = useOnce();
  const [failed, setFailed] = useState(false);
  const showAddress = useDraftAddress();

  async function save(value: DraftText) {
    // False: the storage is blocked or full.
    const saved = await browser.save(value).then(() => true, () => false);
    if (saved) confirmCopy(campaign.id, value.saved);
    if (isNew && (saved || browser.keepUnsaved(value))) showAddress(campaign.id);
    return saved;
  }
  const auto = useAutoSave(text, isNew ? null : text.opened, save, queue);

  /** A failed save sends nothing. */
  async function sendText() {
    // A new alert for each failure, so that a screen reader announces a second failure too.
    setFailed(false);
    const sent = (await auto.saveNow()) && (await browser.send(text).then(() => true, () => false));
    if (sent) router.push(dashboard.href);
    else setFailed(true);
    return sent;
  }

  return { auto, busy, failed, send: () => void once(sendText) };
}
