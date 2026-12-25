import { useLocale, useTranslations } from "next-intl";
import type { Dispatch, SetStateAction } from "react";

import type { Locale } from "../../i18n/routing";
import { makeDraft } from "../../lib/campaignDraft";
import { sameParts, trimParts, type DraftPartName, type DraftParts } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";

/** The parts that the shelter changed. The other parts are the template of the facts. */
export type Edits = Partial<DraftParts>;
export type SetEdits = Dispatch<SetStateAction<Edits>>;

/**
 * The text of the editor: the template of the facts with the edits of the shelter. The fields and the preview read it, so
 * each key changes the preview. kept is the text to keep, or undefined while the text is only the template. changed: the
 * shelter changed the text that the editor opened with.
 */
export function useDraftText(campaign: EditorCampaign, edits: Edits, setEdits: SetEdits) {
  const t = useTranslations("CampaignDraft");
  const draft = makeDraft(campaign, (key, values) => t(key, values), useLocale() as Locale);
  const template = Object.fromEntries(draft.map(({ part, text }) => [part, text])) as DraftParts;
  const parts = { ...template, ...edits };
  const saved = trimParts(parts);
  const changed = !sameParts(saved, trimParts(campaign.parts ?? template));
  const kept = campaign.parts || !sameParts(saved, trimParts(template)) ? saved : undefined;
  const setPart = (name: DraftPartName, value: string) => setEdits((current) => ({ ...current, [name]: value }));
  return { draft, parts, saved, kept, changed, setPart };
}

export type DraftText = ReturnType<typeof useDraftText>;
