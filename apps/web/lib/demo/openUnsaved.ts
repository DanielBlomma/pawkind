import type { Locale } from "../../i18n/routing";
import { newerCopy } from "../draftCopy";
import { draftPartNames, type DraftEdits, type DraftParts } from "../draftParts";
import type { NewDraft } from "../pendingRecord";
import type { DraftTranslate } from "../storyTexts";
import { readUnsaved } from "./unsavedDemo";

/**
 * An unsaved campaign as the form opens it. locale: the language of an edited text, or none while the text is the template.
 * translate: the template in that language, when it is not the page language.
 */
export interface UnsavedDemo {
  id: string;
  draft: NewDraft;
  parts: DraftParts;
  edits: DraftEdits;
  locale?: Locale;
  factsLocale: Locale;
  translate?: DraftTranslate;
}

/** The unsaved campaign of the tab with this id (B-196). A draft copy with a later change has the text of the last key. */
export function openUnsaved(id: string): UnsavedDemo | null {
  const unsaved = readUnsaved();
  if (unsaved?.campaign.id !== id) return null;
  const { campaign: draft, locale } = unsaved;
  const edits = { ...unsaved.edits };
  const copy = newerCopy(id);
  const later = copy && (copy.count ?? 0) > (edits.count ?? 0) ? copy : null;
  const parts = later?.parts ?? unsaved.parts;
  for (const name of draftPartNames) if (parts[name] !== unsaved.parts[name]) edits[name] = parts[name];
  if (later) edits.count = later.count;
  const edited = draftPartNames.some((name) => edits[name] !== undefined);
  return { id, draft, parts, edits, locale: edited ? locale : undefined, factsLocale: draft.factsLocale };
}
