import { useRef, useState } from "react";

/**
 * One action at a time: a double click counts once. The action is true when a new page opens: busy stays true until
 * that. Else the shelter can do the action again.
 */
export function useOnce() {
  // A ref, because two fast clicks come before React renders again.
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  async function once(action: () => Promise<boolean>) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    if (await action()) return;
    running.current = false;
    setBusy(false);
  }
  return { busy, once };
}
