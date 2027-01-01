import { useState } from "react";

import type { UnsavedDemo } from "../../lib/demo/openUnsaved";
import { textQueue } from "../draftEditor/textQueue";
import type { Edits } from "../draftEditor/useDraftText";

/**
 * The one draft of the form in the browser (B-180): its id, its saves and the edits of step 3. The form keeps them when
 * Back opens step 2, so a corrected fact changes the same draft. unsaved: the draft before a reload (B-196).
 */
export function useBrowserDraft(unsaved?: UnsavedDemo) {
  const [id] = useState(() => unsaved?.id ?? crypto.randomUUID());
  const [queue] = useState(textQueue);
  const [edits, setEdits] = useState<Edits>(unsaved?.edits ?? {});
  const { locale, factsLocale, translate } = unsaved ?? {};
  return { id, locale, factsLocale, translate, queue, edits, setEdits };
}

export type BrowserDraft = ReturnType<typeof useBrowserDraft>;
