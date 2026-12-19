import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { DraftParts } from "../../lib/draftParts";
import { moveTabDraft, sameParts } from "../../lib/moveTabDraft";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { publishOwnRevision, saveOwnRevision } from "../../lib/ownCampaignActions";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { useOwnCall } from "./useOwnCall";

/** Save and publish in the API (B-22). Without own, the first save moves a draft of the tab to the API (moveTabDraft). */
export function useOwnSync(own: OwnCampaign | undefined, setParts: (parts: DraftParts) => void, draft: EditorCampaign) {
  const locale = useLocale() as Locale;
  const { shelterId, draftsKey } = useDashboard();
  const { busy, current, error, call, release, clear } = useOwnCall(own);

  /** A new revision only for a changed text. True when the newest revision has this text. */
  async function save(parts: DraftParts) {
    if (current && sameParts(parts, current.revision.parts)) return true;
    const result = await call(() =>
      current ? saveOwnRevision(shelterId, current.id, parts) : moveTabDraft(draft, parts, shelterId, locale, draftsKey),
    );
    if (!result) return false;
    release("error" in result ? result.error : null);
    return !("error" in result);
  }

  /** Sends the revision of the preview. True after the publish: the page stays busy until the dashboard opens. */
  async function publish() {
    if (!current) return false;
    const result = await call(() => publishOwnRevision(shelterId, current.id, current.revision.number));
    if (!result) return false;
    if (!("error" in result)) return true;
    if (result.campaign) setParts(result.campaign.revision.parts);
    release(result.error);
    return false;
  }

  return { busy, error, save, publish, clear };
}
