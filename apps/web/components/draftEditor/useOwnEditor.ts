import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { DraftParts } from "../../lib/draftParts";
import type { OwnCampaign } from "../../lib/ownCampaign";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { useOwnPhoto } from "./useOwnPhoto";
import { useOwnSync } from "./useOwnSync";

/**
 * The API part of the editor (B-22, B-66): the save and the send, the photo that the API keeps, and the language of the
 * story. The language is the saved language of the campaign, or the page language that a move of a tab draft saves.
 */
export function useOwnEditor(campaign: EditorCampaign, own: OwnCampaign | undefined, setParts: (parts: DraftParts) => void) {
  const { api } = useDashboard();
  const locale = useLocale() as Locale;
  const photo = useOwnPhoto(campaign.photo);
  const sync = useOwnSync(own, setParts, campaign, photo);
  if (!api) return { api, sync, campaign };
  return { api, sync, campaign: { ...campaign, photo: photo.path }, send: { ...sync, photo }, language: own?.locale ?? locale };
}
