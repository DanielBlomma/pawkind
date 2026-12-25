import { useState } from "react";

import { textQueue } from "../draftEditor/textQueue";
import type { Edits } from "../draftEditor/useDraftText";

/**
 * The one draft of the form in the browser (B-180): its id, its saves and the edits of step 3. The form keeps them when
 * Back opens step 2, so a corrected fact changes the same draft.
 */
export function useBrowserDraft() {
  const [id] = useState(() => crypto.randomUUID());
  const [queue] = useState(textQueue);
  const [edits, setEdits] = useState<Edits>({});
  return { id, queue, edits, setEdits };
}

export type BrowserDraft = ReturnType<typeof useBrowserDraft>;
