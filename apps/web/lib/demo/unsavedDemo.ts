import type { Locale } from "../../i18n/routing";
import { keepCopy } from "../draftCopy";
import type { DraftParts } from "../draftParts";
import { isNewCampaign } from "../newCampaignStore";
import type { EditorCampaign } from "../ownCampaignMap";
import type { NewDraft } from "../pendingRecord";

/** parts: the text of step 3. edits: the parts that the shelter changed. */
interface UnsavedText {
  parts: DraftParts;
  edits: Partial<DraftParts>;
}
/** A new demo campaign that the demo store did not keep (B-196). locale: the language of the text. */
interface Unsaved extends UnsavedText {
  campaign: NewDraft & { id: string; factsLocale: Locale };
  locale: Locale;
}

/** The tab keeps one unsaved campaign: a later one replaces it. */
const unsavedKey = "pawkind-demo-unsaved";

export function readUnsaved(): Unsaved | null {
  try {
    const unsaved = JSON.parse(sessionStorage.getItem(unsavedKey) ?? "null") as Unsaved | null;
    return unsaved && isNewCampaign(unsaved.campaign) ? unsaved : null;
  } catch {
    return null; // No storage or no JSON: no campaign.
  }
}

/** One write, in the tab only. False when the browser blocks the storage or it is full. */
export function keepUnsaved(campaign: EditorCampaign, { parts, edits }: UnsavedText, page: Locale): boolean {
  const { locale = page, factsLocale = page } = campaign;
  try {
    sessionStorage.setItem(unsavedKey, JSON.stringify({ campaign: { ...campaign, factsLocale }, parts, edits, locale }));
    return true;
  } catch {
    return false;
  }
}

/** Removes the unsaved campaign with this id: the demo store has it. */
export function dropUnsaved(id: string) {
  if (readUnsaved()?.campaign.id === id) sessionStorage.removeItem(unsavedKey);
}

/** Reset demo: removes the unsaved campaign of this tab and the copy of its text. */
export function resetUnsaved() {
  const id = readUnsaved()?.campaign.id;
  if (!id) return;
  keepCopy(id, null);
  dropUnsaved(id);
}
