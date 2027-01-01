import type { Locale } from "../../i18n/routing";
import { keepCopy } from "../draftCopy";
import type { DraftEdits, DraftParts } from "../draftParts";
import { isNewCampaign } from "../newCampaignStore";
import type { EditorCampaign } from "../ownCampaignMap";
import type { NewDraft } from "../pendingRecord";

/** A new demo campaign that the demo store did not keep (B-196). parts: the text of step 3, in locale. */
interface Unsaved {
  campaign: NewDraft & { id: string; factsLocale: Locale };
  parts: DraftParts;
  edits: DraftEdits;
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

/** One write, in the tab only. The text copy of the campaign that it replaces goes too. False: the storage is blocked or full. */
export function keepUnsaved(campaign: EditorCampaign, { parts, edits }: Pick<Unsaved, "parts" | "edits">, page: Locale): boolean {
  const { id, locale = page, factsLocale = page } = campaign;
  const before = readUnsaved()?.campaign.id;
  try {
    sessionStorage.setItem(unsavedKey, JSON.stringify({ campaign: { ...campaign, factsLocale }, parts, edits, locale }));
  } catch {
    return false;
  }
  if (before && before !== id) keepCopy(before, null);
  return true;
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
