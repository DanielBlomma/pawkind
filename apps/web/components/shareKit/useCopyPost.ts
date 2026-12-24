"use client";

import { useState } from "react";
import { flushSync } from "react-dom";

import type { SharePost } from "../../lib/shareKit";
import { isCopyBusy, setCopyBusy } from "./copyLock";

export type CopyNote = { post: SharePost; copied: boolean } | null;

/**
 * Copies the full text of a post, one copy at a time (copyLock). Each copy clears the note first, so the live region
 * speaks again. A blocked copy selects the text of the post (its element textId), so the shelter can copy it by hand.
 */
export function useCopyPost() {
  const [note, setNote] = useState<CopyNote>(null);
  async function copy(post: SharePost, textId: string) {
    if (isCopyBusy()) return;
    setCopyBusy(true);
    flushSync(() => setNote(null));
    try {
      await navigator.clipboard.writeText(post.text);
      setNote({ post, copied: true });
    } catch {
      // Without a clipboard API the error is synchronous: wait one microtask, so the empty text is seen before the note.
      await Promise.resolve();
      const text = document.getElementById(textId);
      if (text) window.getSelection()?.selectAllChildren(text);
      setNote({ post, copied: false });
    } finally {
      setCopyBusy(false);
    }
  }
  return { note, copy };
}
