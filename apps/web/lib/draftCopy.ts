import type { Locale } from "../i18n/routing";
import { isSavedParts, sameParts, trimParts, type DraftEdits, type DraftParts } from "./draftParts";

/** revision: the revision of the API that has this text, or none while no store confirms the text. locale: of the text. */
export interface DraftCopy {
  parts: DraftParts;
  revision?: number;
  edits?: DraftEdits;
  locale?: Locale;
}

const keyOf = (id: string) => `pawkind-draft-copy-${id}`;

function readCopy(id: string): DraftCopy | null {
  try {
    const copy = JSON.parse(sessionStorage.getItem(keyOf(id)) ?? "null") as DraftCopy | null;
    return copy?.parts && isSavedParts(copy.parts) ? copy : null;
  } catch {
    return null; // No storage or no JSON: no copy.
  }
}

/**
 * The tab keeps a copy of the newest text of a draft, so that a reload just after a key, or after a failed save, does not
 * lose it. null removes the copy.
 */
export function keepCopy(id: string, copy: DraftCopy | null) {
  try {
    if (copy) sessionStorage.setItem(keyOf(id), JSON.stringify(copy));
    else sessionStorage.removeItem(keyOf(id));
  } catch {
    return; // The browser blocks the storage or it is full: then only the store of the draft keeps the text.
  }
}

/**
 * The store has this text now. A copy with newer text stays. With a revision of the API the copy also stays, because the
 * router can show the page again with the older text of its first answer.
 */
export function confirmCopy(id: string, saved: DraftParts, revision?: number) {
  const copy = readCopy(id);
  if (copy && sameParts(trimParts(copy.parts), saved)) keepCopy(id, revision ? { parts: saved, revision } : null);
}

/** The copy when its text is newer than the opened text (opened: its revision in the API), else null. */
export function newerCopy(id: string, opened = 0): DraftCopy | null {
  const copy = readCopy(id);
  return copy && (copy.revision === undefined || copy.revision > opened) ? copy : null;
}
