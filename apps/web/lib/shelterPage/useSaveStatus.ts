import { useState } from "react";

import type { CardStatus } from "./cardSaver";
import type { Result } from "./store";

/** The status of one save: Saving, Saved, or the error. apply keeps the new value on the page. */
export function useSaveStatus() {
  const [status, setStatus] = useState<CardStatus | null>(null);
  async function run<T>(work: Promise<Result<T>>, apply: (value: T) => boolean) {
    setStatus("saving");
    const result = await work;
    if (!("ok" in result)) return setStatus(result.error);
    setStatus(apply(result.ok) ? "saved" : "unavailable");
  }
  return { status, setStatus, run };
}
