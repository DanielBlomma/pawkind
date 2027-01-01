import { useEffect, useRef } from "react";

import { keepCopy, newerCopy } from "../../lib/draftCopy";
import type { DraftParts } from "../../lib/draftParts";
import type { SaveStatus } from "./saveStatus";
import type { DraftText, SetEdits } from "./useDraftText";

interface Props {
  id: string;
  status: SaveStatus | null;
  text: DraftText;
  setEdits: SetEdits;
  /** Shows a text that the API already has (useOwnEditor). */
  show?: (parts: DraftParts) => void;
  /** The revision that the page opened with. None for the browser stores. */
  opened?: number;
  /** Step 3 of a new campaign: the form already has the edits, so the copy does not come back here. openUnsaved reads its edits. */
  isNew?: boolean;
}

/**
 * Keeps each change of the text in the tab at once (lib/draftCopy.ts), and puts a newer copy back when the editor opens.
 * The automatic save then saves an unsaved copy, and the save confirms it.
 */
export function useDraftCopy({ id, status, text, setEdits, show = setEdits, opened, isNew = false }: Props) {
  // The server has no copy, so the first render shows the opened text.
  useEffect(() => {
    const copy = isNew ? null : newerCopy(id, opened);
    if (!copy) return;
    if (copy.revision) show(copy.parts);
    else setEdits(copy.parts);
  }, [id, opened, setEdits, show, isNew]);
  const { locale } = text;
  const edits = isNew ? text.edits : undefined;
  const { title, story, need } = text.parts;
  const changed = useRef(false);
  useEffect(() => {
    if (status === "saved") return;
    // Before the first change, the copy can still be newer than the opened text.
    if (status === null && !changed.current) return;
    changed.current = true;
    keepCopy(id, status === null ? null : { parts: { title, story, need }, edits, locale });
  }, [id, status, title, story, need, edits, locale]);
}
