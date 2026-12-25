"use client";

import { useEffect, useRef, useState } from "react";

import type { ShareKit } from "../../lib/shareKit";
import { waitForShareKit } from "../../lib/waitForShareKit";

/** undefined: not read yet. null: no answer. */
export type KitResult = ShareKit | null | undefined;

/**
 * The Share kit of one campaign. The reads run only while the kit is open (wanted), and one loop at a time (active),
 * so an older answer never replaces a newer one. A kit that is ready, failed or not loaded stays as it is.
 * opened: true from the first open, also when the kit is closed again.
 */
export function useShareKit(shelterId: string, id: string) {
  const [kit, setKit] = useState<KitResult>(undefined);
  const [shown, setShown] = useState(false);
  const [opened, setOpened] = useState(false);
  const latest = useRef<KitResult>(undefined);
  const wanted = useRef(false);
  const active = useRef(false);
  useEffect(() => () => void (wanted.current = false), []);

  function show(result: KitResult) {
    latest.current = result;
    setKit(result);
  }

  async function load(retry: boolean) {
    if (active.current) return;
    active.current = true;
    const result = await waitForShareKit(shelterId, id, retry, () => wanted.current);
    active.current = false;
    show(result);
  }

  function open() {
    wanted.current = true;
    setShown(true);
    setOpened(true);
    const now = latest.current;
    if (now === undefined || now?.state === "in_progress") void load(false);
  }

  function close() {
    wanted.current = false;
    setShown(false);
  }

  function tryAgain() {
    show(undefined);
    void load(true);
  }

  return { kit, shown, opened, open, close, tryAgain };
}
