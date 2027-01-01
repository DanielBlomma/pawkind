import type { NewDraft } from "../../lib/pendingRecord";
import { serialSaver } from "../../lib/shelterPage/serialSaver";
import type { Known, Save } from "./saveStatus";
import type { DraftText } from "./useDraftText";

type Value = { text: DraftText; save: Save; report: (known: Known) => void };

/**
 * The saves of one draft, one at a time; the newest text goes last (serialSaver). The form keeps the queue when Back opens
 * step 2, so the corrected facts go after a slow save. Each render makes a new text, so only the store finds out if the
 * parts are really new. report gets the text and the status of each save. stored: true after the first good save.
 * facts: the last ones that step 2 accepted, so a slow save from before Back does not keep older facts in the tab (B-196).
 */
export function textQueue() {
  let stored = false;
  let facts: NewDraft | undefined;
  const saver = serialSaver<Value>(
    null,
    (a, b) => a.text === b.text,
    async ({ text, save, report }) => {
      report({ parts: text.saved, status: "saving" });
      const kept = await save(text);
      stored ||= kept;
      report({ parts: text.saved, status: kept ? "saved" : "failed" });
      return kept ? { text, save, report } : null;
    },
  );
  return { ...saver, stored: () => stored, facts: () => facts, accept: (next: NewDraft) => void (facts = next) };
}

export type TextQueue = ReturnType<typeof textQueue>;
