import type { EditorPage } from "./editorPage";

/** The demo page of the tab (#2749). Only this tab writes it, so the listeners are only of this tab. */
const key = "pawkind-shelter-page-demo";
const listeners = new Set<() => void>();

export function subscribeDemo(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The stored text, or null without storage or when the browser blocks it. */
export function readDemo(): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Keeps the page in the tab. False when the browser refuses it (for example, the storage is full). */
export function writeDemo(page: EditorPage): boolean {
  try {
    sessionStorage.setItem(key, JSON.stringify(page));
  } catch {
    return false;
  }
  for (const listener of listeners) listener();
  return true;
}

/** The stored page of this shelter, or null for no text, bad text or another shelter. */
export function parseDemo(text: string | null, shelter: string): EditorPage | null {
  if (!text) return null;
  try {
    const page = JSON.parse(text) as EditorPage | null;
    return page?.id === shelter && Array.isArray(page.team) && Array.isArray(page.campaigns) ? page : null;
  } catch {
    return null;
  }
}
