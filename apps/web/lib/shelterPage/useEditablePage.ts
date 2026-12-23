import { useMemo, useState, useSyncExternalStore } from "react";

import { parseDemo, readDemo, subscribeDemo, writeDemo } from "./demoStorage";
import { editorPage, type EditorPage } from "./editorPage";
import type { ShelterPageData } from "./types";

/** The server has no tab storage. */
const notRead = () => null;

/**
 * The page of the edit mode and its update. A member changes React state; the demo keeps the page in the tab, so
 * it comes back after a reload of the tab (#2749). update is false when the tab refuses to keep the change.
 */
export function useEditablePage(initial: ShelterPageData, demo: boolean) {
  const start = useMemo(() => editorPage(initial), [initial]);
  const [state, setState] = useState(start);
  const stored = useSyncExternalStore(subscribeDemo, readDemo, notRead);
  const page = demo ? (parseDemo(stored, initial.id) ?? start) : state;
  const update = (change: (page: EditorPage) => EditorPage): boolean => {
    if (!demo) {
      setState(change);
      return true;
    }
    return writeDemo(change(parseDemo(readDemo(), initial.id) ?? start));
  };
  return { page, update };
}
