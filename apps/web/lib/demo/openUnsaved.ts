import type { Locale } from "../../i18n/routing";
import { newerCopy } from "../draftCopy";
import { draftPartNames, type DraftParts } from "../draftParts";
import type { NewDraft } from "../pendingRecord";
import { readUnsaved } from "./unsavedDemo";

/** An unsaved campaign as the form opens it. locale: the language of an edited text. */
export interface UnsavedDemo {
  id: string;
  draft: NewDraft;
  edits: Partial<DraftParts>;
  locale?: Locale;
  factsLocale: Locale;
}

/**
 * The unsaved campaign of the tab with this id (B-196). The draft copy can have a newer text, of the last key before the
 * reload. In another page language, an edited text keeps all its parts, and a text with no edit is the template.
 */
export function openUnsaved(id: string, page: Locale): UnsavedDemo | null {
  const unsaved = readUnsaved();
  if (unsaved?.campaign.id !== id) return null;
  const { campaign: draft, parts, locale } = unsaved;
  const newest = newerCopy(id)?.parts ?? parts;
  const edits = { ...unsaved.edits };
  for (const name of draftPartNames) if (newest[name] !== parts[name]) edits[name] = newest[name];
  const opened = { id, draft, factsLocale: draft.factsLocale };
  if (Object.keys(edits).length === 0) return { ...opened, edits };
  return { ...opened, edits: locale === page ? edits : newest, locale };
}
