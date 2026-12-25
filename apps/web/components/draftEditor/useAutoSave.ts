import { useCallback, useEffect, useRef, useState } from "react";

import { trimParts, type DraftParts } from "../../lib/draftParts";
import { statusOf, type Known, type Save } from "./saveStatus";
import { textSaver } from "./textSaver";
import type { DraftText } from "./useDraftText";

const pauseMs = 1000;

/**
 * Saves the text 1 s after the last key, and when the editor goes away (B-180). The status is "saving" from the first key
 * until the store confirms this text, so "saved" is always true. It is null while the text is as it opened. opened null:
 * a new draft, which it saves at once.
 */
export function useAutoSave(text: DraftText, opened: DraftParts | null, save: Save) {
  const [known, setKnown] = useState<Known | null>(opened && { parts: opened, status: null });
  const [saver] = useState(() => textSaver(setKnown));
  const status = statusOf(text, known);

  const newest = useRef({ text, save, status });
  useEffect(() => void (newest.current = { text, save, status }));
  /** True when the store has the text of the screen. */
  const saveNow = useCallback(() => saver.save(newest.current), [saver]);

  const pause = known ? pauseMs : 0;
  const { title, story, need } = text.saved;
  useEffect(() => {
    if (status !== "saving") return;
    const timer = setTimeout(() => void saveNow(), pause);
    return () => clearTimeout(timer);
  }, [status, saveNow, pause, title, story, need]);
  const leave = useCallback(() => void (newest.current.status === "saving" && saveNow()), [saveNow]);
  useEffect(() => leave, [leave]);

  /** The editor shows these parts, and they wait for the first change of the shelter: the AI draft (#2814). */
  const show = useCallback((parts: DraftParts) => setKnown({ parts: trimParts(parts), status: null }), []);
  return { status, saveNow, show };
}

export type AutoSave = ReturnType<typeof useAutoSave>;
