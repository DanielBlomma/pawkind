import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { sameParts } from "../../lib/draftParts";
import { moveTabDraft, showDraftAddress } from "../../lib/moveTabDraft";
import type { OwnCampaign } from "../../lib/ownCampaign";
import { saveOwnRevision } from "../../lib/ownCampaignActions";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import type { DraftText } from "./useDraftText";
import { useNewestCampaign } from "./useNewestCampaign";
import type { OwnPhoto } from "./useOwnPhoto";

const unavailable = { error: "unavailable" } as const;

/**
 * Keeps a text in the API, as a new revision only for a changed text. The first save of a draft of the tab makes the
 * campaign and uploads its photo.
 */
export function useKeepText(campaign: EditorCampaign, own: OwnCampaign | undefined, photo: OwnPhoto) {
  const page = useLocale() as Locale;
  const { shelterId } = useDashboard();
  const api = useNewestCampaign(own);

  async function move(text: DraftText) {
    const moved = await moveTabDraft(campaign, text.kept, shelterId, campaign.locale ?? page).catch(() => unavailable);
    api.know(moved);
    if ("error" in moved) return;
    showDraftAddress(moved.campaign.id);
    if (campaign.photo) await photo.upload(moved.campaign.id, campaign.photo);
  }

  /** True when the API has the text. A server action rejects without a network. */
  async function keep(text: DraftText): Promise<boolean> {
    if (!api.newest.current) await move(text);
    const known = api.newest.current;
    if (!known) return false;
    const same = sameParts(text.saved, known.revision.parts);
    const kept = same ? { campaign: known } : await saveOwnRevision(shelterId, known.id, text.saved).catch(() => unavailable);
    api.know(kept);
    return !("error" in kept);
  }

  return { ...api, keep };
}

export type KeepText = ReturnType<typeof useKeepText>;
