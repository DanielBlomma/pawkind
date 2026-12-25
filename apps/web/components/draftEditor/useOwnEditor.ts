import { useState } from "react";

import { useHydrated } from "../../lib/useHydrated";
import { useDashboard } from "../DashboardContext";
import type { EditorProps } from "./CampaignEditor";
import { useAiDraft } from "./useAiDraft";
import { useDraftText } from "./useDraftText";
import { useKeepText } from "./useKeepText";
import { useOwnPhoto } from "./useOwnPhoto";
import { useOwnSave } from "./useOwnSave";

/** The state of the editor of an approved own shelter: the text, the AI draft, the photo, the place, and Save and Send. */
export function useOwnEditor({ campaign, own, edits, setEdits }: EditorProps) {
  const { href, query } = useDashboard();
  const [place, setPlace] = useState("");
  const text = useDraftText(campaign, edits, setEdits);
  const photo = useOwnPhoto(campaign.photo);
  const source = useAiDraft(own, setEdits);
  const api = useOwnSave(own, useKeepText(campaign, text, photo), place, setEdits);
  const disabled = !useHydrated() || api.busy || photo.busy || source === "waiting";
  // A new campaign opens its draft page, where the AI draft starts (B-28). A saved draft goes back to the dashboard.
  const save = () => api.save((id) => (campaign.id ? href : `/shelters/drafts/${id}${query}`));
  return { text, source, disabled, save, fields: { api, photo, place, setPlace, disabled } };
}
