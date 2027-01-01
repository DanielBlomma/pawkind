import { useLocale } from "next-intl";
import type { Dispatch, SetStateAction } from "react";

import type { Locale } from "../../i18n/routing";
import { makeDraft } from "../../lib/campaignDraft";
import { sameParts, trimParts, type DraftEdits, type DraftPartName, type DraftParts } from "../../lib/draftParts";
import { draftTranslate } from "../../lib/draftTranslate";
import type { EditorCampaign } from "../../lib/ownCampaignMap";

/** The parts that the shelter changed. The other parts are the template of the facts. */
export type Edits = DraftEdits;
export type SetEdits = Dispatch<SetStateAction<Edits>>;

/**
 * The text of the editor: the template of the facts with the edits of the shelter. The fields and the preview read it, so
 * each key changes the preview. kept is the text to keep, or undefined while the text is only the template. opened: the text
 * that the editor opened with. locale: the language of the text.
 */
export function useDraftText(campaign: EditorCampaign, edits: Edits, setEdits: SetEdits) {
  const page = useLocale() as Locale;
  const locale = campaign.locale ?? page;
  const draft = makeDraft(campaign, draftTranslate(locale), locale);
  const template = Object.fromEntries(draft.map(({ part, text }) => [part, text])) as DraftParts;
  const { title = template.title, story = template.story, need = template.need } = edits;
  const parts = { title, story, need };
  const saved = trimParts(parts);
  const opened = trimParts(campaign.parts ?? template);
  const kept = campaign.parts || !sameParts(saved, trimParts(template)) ? saved : undefined;
  const setPart = (name: DraftPartName, value: string) => setEdits((current) => ({ ...current, [name]: value, count: (current.count ?? 0) + 1 }));
  return { draft, parts, edits, locale, saved, kept, opened, setPart };
}

export type DraftText = ReturnType<typeof useDraftText>;
