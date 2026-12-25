import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { sameParts } from "../../lib/draftParts";
import { moveTabDraft, showDraftAddress } from "../../lib/moveTabDraft";
import type { OwnCampaign, OwnResult } from "../../lib/ownCampaign";
import { saveOwnRevision } from "../../lib/ownCampaignActions";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import type { DraftText } from "./useDraftText";
import type { OwnPhoto } from "./useOwnPhoto";

/**
 * Keeps the text of the screen in the API, as a new revision only for a changed text. The first save makes the campaign
 * from a new campaign or a draft of the tab, and uploads its photo: without the photo it is not complete. On an error, the text of
 * the screen stays.
 */
export function useKeepText(campaign: EditorCampaign, text: DraftText, photo: OwnPhoto) {
  const page = useLocale() as Locale;
  const { shelterId } = useDashboard();

  async function keep(current: OwnCampaign | undefined): Promise<OwnResult> {
    if (!current) return moveTabDraft(campaign, text.kept, shelterId, campaign.locale ?? page);
    if (sameParts(text.saved, current.revision.parts)) return { campaign: current };
    return saveOwnRevision(shelterId, current.id, text.saved);
  }

  return async (current: OwnCampaign | undefined): Promise<OwnResult> => {
    const kept = await keep(current);
    if ("error" in kept || !campaign.photo) return kept;
    const hasPhoto = current ? photo.path : await photo.upload(kept.campaign.id, campaign.photo);
    if (hasPhoto) return kept;
    showDraftAddress(kept.campaign.id);
    return { error: "incomplete", missing: ["photo"], campaign: kept.campaign };
  };
}
