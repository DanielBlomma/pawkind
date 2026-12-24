import { useState } from "react";

import type { CardStatus } from "./cardSaver";
import { serialSaver } from "./serialSaver";
import type { Result } from "./store";

/** The value is the saved value again: an error of before is not true now. */
const clearError = (old: CardStatus | null) => (old === "saving" || old === "saved" ? old : null);

/**
 * The saves of one field of the page (the about text, the place), one at a time (serialSaver), and their status.
 * apply keeps the confirmed value on the page; it is false when the tab refuses it.
 */
export function useFieldSaver<V, R>(
  first: V,
  same: (a: V, b: V) => boolean,
  send: (value: V) => Promise<Result<R>>,
  apply: (result: R) => boolean,
) {
  const [status, setStatus] = useState<CardStatus | null>(null);
  const [saver] = useState(() =>
    serialSaver(first, same, async (value: V) => {
      setStatus("saving");
      const result = await send(value);
      if (!("ok" in result)) return (setStatus(result.error), null);
      const kept = apply(result.ok);
      setStatus(kept ? "saved" : "unavailable");
      return kept ? value : null;
    }, () => setStatus(clearError)),
  );
  return { status, save: saver.save };
}
