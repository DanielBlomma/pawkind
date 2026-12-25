import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import { sameParts } from "../../lib/draftParts";
import { moveTabDraft } from "../../lib/moveTabDraft";
import type { OwnCampaign, OwnResult } from "../../lib/ownCampaign";
import { saveOwnRevision } from "../../lib/ownCampaignActions";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import type { DraftText } from "./useDraftText";
import type { OwnPhoto } from "./useOwnPhoto";

/**
 * Keeps the text of the screen in the API, as a new revision only for a changed text. The first save makes the campaign
 * from a new campaign or a draft of the tab, and uploads its photo. On an error, the text of the screen stays.
 */
export function useKeepText(campaign: EditorCampaign, text: DraftText, photo: OwnPhoto) {
  const page = useLocale() as Locale;
  const { shelterId } = useDashboard();
  return async (current: OwnCampaign | undefined): Promise<OwnResult> => {
    if (current && sameParts(text.saved, current.revision.parts)) return { campaign: current };
    if (current) return saveOwnRevision(shelterId, current.id, text.saved);
    const made = await moveTabDraft(campaign, text.kept, shelterId, campaign.locale ?? page);
    if ("error" in made || !campaign.photo) return made;
    const photoKept = await photo.upload(made.campaign.id, campaign.photo);
    return photoKept ? made : { error: "incomplete", missing: ["photo"], campaign: made.campaign };
  };
}
