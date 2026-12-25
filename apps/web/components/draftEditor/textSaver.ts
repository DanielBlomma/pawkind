import { serialSaver } from "../../lib/shelterPage/serialSaver";
import type { Known, Save } from "./saveStatus";
import type { DraftText } from "./useDraftText";

type Value = { text: DraftText; save: Save };

/**
 * One save of the draft text at a time; the newest text goes last (serialSaver). Each render makes a new text, so only the
 * store finds out if the parts are really new. report gives the answer for the text.
 */
export function textSaver(report: (known: Known) => void) {
  return serialSaver<Value>(
    null,
    (a, b) => a.text === b.text,
    async (value) => {
      const kept = await value.save(value.text);
      report({ parts: value.text.saved, status: kept ? "saved" : "failed" });
      return kept ? value : null;
    },
  );
}
