import type { NewDraft } from "../pendingRecord";
import { keepUnsaved, readUnsaved } from "./unsavedDemo";

/** Step 2 accepted new facts or a new photo: the unsaved campaign with this id gets them at once, and keeps its text edits. */
export function updateUnsaved(id: string, facts: NewDraft) {
  const unsaved = readUnsaved();
  if (unsaved?.campaign.id === id) keepUnsaved({ ...unsaved.campaign, ...facts }, unsaved);
}
