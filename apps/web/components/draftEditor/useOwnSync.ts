import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { DraftParts } from "../../lib/draftParts";
import { moveTabDraft, sameParts } from "../../lib/moveTabDraft";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { saveOwnRevision } from "../../lib/ownCampaignActions";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { useOwnCall } from "./useOwnCall";
import type { OwnPhoto } from "./useOwnPhoto";
import { useOwnSend } from "./useOwnSend";

/**
 * Save and send in the API (B-22). Without own, the first save moves a draft of the tab to the API (moveTabDraft), and
 * then uploads its photo (B-66).
 */
export function useOwnSync(own: OwnCampaign | undefined, setParts: (parts: DraftParts) => void, draft: EditorCampaign, photo: OwnPhoto) {
  const locale = useLocale() as Locale;
  const { shelterId, draftsKey } = useDashboard();
  const ownCall = useOwnCall(own);
  const { busy, current, error, call, release, clear } = ownCall;
  const send = useOwnSend(ownCall, setParts);

  /** A new revision only for a changed text. True when the newest revision has this text. */
  async function save(parts: DraftParts) {
    if (current && sameParts(parts, current.revision.parts)) return true;
    const result = await call(() =>
      current ? saveOwnRevision(shelterId, current.id, parts) : moveTabDraft(draft, parts, shelterId, locale, draftsKey),
    );
    if (!result) return false;
    if (!current && result.campaign && draft.photo) await photo.upload(result.campaign.id, draft.photo);
    release("error" in result ? result.error : null);
    return !("error" in result);
  }

  return { busy, error, id: current?.id, save, clear, ...send };
}
