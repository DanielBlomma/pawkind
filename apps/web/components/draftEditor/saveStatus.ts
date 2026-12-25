import { checkParts, sameParts, type DraftParts } from "../../lib/draftParts";
import type { DraftText } from "./useDraftText";

/** Keeps the text in the store of the draft. True when the store has it. It never rejects. */
export type Save = (text: DraftText) => Promise<boolean>;
/** The text of the last save. status null: the text that the editor opened with, before the first save. */
export type Known = { parts: DraftParts; status: "saving" | "saved" | "failed" | null };
/** invalid: a part is empty or too long, so nothing is saved. */
export type SaveStatus = "saving" | "saved" | "failed" | "invalid";

/** The status of the text of the screen. It is "saving" until the store answers for exactly this text. */
export function statusOf(text: DraftText, known: Known | null): SaveStatus | null {
  if (Object.keys(checkParts(text.parts)).length > 0) return "invalid";
  return known && sameParts(text.saved, known.parts) ? known.status : "saving";
}
