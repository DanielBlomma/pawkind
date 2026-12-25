import { useRef, useState } from "react";

/**
 * One action at a time: a double click counts once. The action is true when it ended well. Then a new page opens, and busy
 * stays true until that. After an error, the shelter can try again.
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
