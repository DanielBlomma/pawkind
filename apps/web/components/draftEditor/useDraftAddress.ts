import { useCallback, useEffect, useRef } from "react";

import { showDraftAddress } from "../../lib/moveTabDraft";

/**
 * Gives the page the address of the draft, only while the editor is open at the address where it opened. So a slow save
 * does not change the address of the next page.
 */
export function useDraftAddress() {
  const opened = useRef<string | null>(null);
  useEffect(() => {
    opened.current = location.pathname;
    return () => {
      opened.current = null;
    };
  }, []);
  return useCallback((id: string) => {
    if (opened.current !== location.pathname) return;
    showDraftAddress(id);
    opened.current = location.pathname;
  }, []);
}
