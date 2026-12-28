import { useCallback, useState } from "react";

import type { DraftParts } from "../../lib/draftParts";
import { useHydrated } from "../../lib/useHydrated";
import type { EditorProps } from "./CampaignEditor";
import { useAiDraft } from "./useAiDraft";
import { useAutoSave } from "./useAutoSave";
import { useDraftCopy } from "./useDraftCopy";
import { useDraftText } from "./useDraftText";
import { useKeepText } from "./useKeepText";
import { useOwnEvidence } from "./useOwnEvidence";
import { useOwnPhoto } from "./useOwnPhoto";
import { useOwnSend } from "./useOwnSend";

/** The state of the editor of an approved own shelter: the text with its automatic save, the AI draft, the photo, the evidence, the place and Send. */
export function useOwnEditor({ campaign, own, queue, edits, setEdits }: EditorProps) {
  const [place, setPlace] = useState("");
  const text = useDraftText(campaign, edits, setEdits);
  const photo = useOwnPhoto(own ? campaign.photo : undefined, own?.id);
  const api = useKeepText(campaign, own, photo);
  const auto = useAutoSave(text, text.opened, api.keep, queue);
  /** Shows a text that the shelter did not write: it is not saved until the shelter changes or sends it. */
  const [showSaved, showApi] = [auto.show, api.show];
  const show = useCallback((parts: DraftParts) => {
    setEdits(parts);
    showSaved(parts);
    showApi(parts);
  }, [setEdits, showSaved, showApi]);
  const id = api.current?.id;
  useDraftCopy({ id: id ?? campaign.id, status: auto.status, text, setEdits, show, opened: own?.revision.number });
  const ai = useAiDraft(own, show);
  const send = useOwnSend(api, auto.saveNow, show, place);
  /** The first save of a draft of the tab makes the campaign (useKeepText). */
  const evidence = useOwnEvidence(own?.id, async () => {
    if (!api.newest.current) await auto.saveNow();
    return api.newest.current?.id;
  });
  const locked = !useHydrated() || send.busy || ai.source === "waiting";
  return { text, auto, ai, locked, send, fields: { id, send, photo, evidence, place, setPlace, disabled: locked || photo.busy || evidence.busy } };
}
