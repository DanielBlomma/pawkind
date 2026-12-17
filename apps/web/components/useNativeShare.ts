import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** The Web Share API, if the browser has it and accepts the data. After a failed share, native is false. */
export function useNativeShare(text: string, url: string) {
  const canShare = useSyncExternalStore(
    subscribe,
    () => typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare({ text, url })),
    () => false,
  );
  // After a failed share, the same click cannot share again, so the donor gets Copy link.
  const [failed, setFailed] = useState(false);

  async function onShare() {
    try {
      await navigator.share({ text, url });
    } catch (error) {
      // The donor closed the share sheet: that is not an error.
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  return { native: canShare && !failed, onShare };
}
