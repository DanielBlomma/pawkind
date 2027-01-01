import { useState } from "react";

import { confirmCopy } from "../../lib/draftCopy";
import type { Save } from "./saveStatus";
import type { TabStore } from "./tabStore";
import type { TextQueue } from "./textQueue";
import { useDraftAddress } from "./useDraftAddress";

/**
 * Keeps a text in the store of the browser. isNew: step 3 of a new campaign. The page gets the address of the draft when a
 * reload can open it: from the store, or from the tab while no save of this form was good (B-196).
 */
export function useTabKeep(id: string, browser: TabStore, queue: TextQueue, isNew: boolean): Save {
  const showAddress = useDraftAddress();
  const [facts] = useState(() => queue.facts());
  return async (text) => {
    // False: the storage is blocked or full, or step 2 accepted newer facts after this editor opened.
    const saved = await browser.save(text, () => queue.facts() !== facts).then(() => true, () => false);
    if (saved) confirmCopy(id, text.saved);
    const reloads = saved || (!queue.stored() && browser.keepUnsaved(text, queue.facts()));
    if (isNew && reloads) showAddress(id);
    return saved;
  };
}
