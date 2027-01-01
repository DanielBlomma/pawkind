import type { Locale } from "../../i18n/routing";
import { newerCopy } from "../draftCopy";
import { draftPartNames, type DraftEdits } from "../draftParts";
import type { NewDraft } from "../pendingRecord";
import { readUnsaved } from "./unsavedDemo";

/** An unsaved campaign as the form opens it. locale: the language of an edited text, or none while the text is the template. */
export interface UnsavedDemo {
  id: string;
  draft: NewDraft;
  edits: DraftEdits;
  locale?: Locale;
  factsLocale: Locale;
}

/** The unsaved campaign of the tab with this id (B-196). A draft copy with a higher count has the edits of the last key. */
export function openUnsaved(id: string): UnsavedDemo | null {
  const unsaved = readUnsaved();
  if (unsaved?.campaign.id !== id) return null;
  const copy = newerCopy(id);
  const later = (copy?.edits?.count ?? 0) > (unsaved.edits.count ?? 0);
  const { edits = {}, locale } = later && copy ? copy : unsaved;
  const edited = draftPartNames.some((name) => edits[name] !== undefined);
  return { id, draft: unsaved.campaign, edits, locale: edited ? locale : undefined, factsLocale: unsaved.campaign.factsLocale };
}
