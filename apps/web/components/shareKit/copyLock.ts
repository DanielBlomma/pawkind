"use client";

import { useSyncExternalStore } from "react";

/**
 * One copy at a time on the dashboard, over all the Share kits: a late answer of the clipboard can then never replace
 * the status of a newer copy, or select another post.
 */
let busy = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setCopyBusy(value: boolean) {
  busy = value;
  listeners.forEach((listener) => listener());
}

export const isCopyBusy = () => busy;

/** True while a copy runs. The server renders no copy. */
export const useCopyBusy = () => useSyncExternalStore(subscribe, isCopyBusy, () => false);
