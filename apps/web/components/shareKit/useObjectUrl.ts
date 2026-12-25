"use client";

import { useEffect, useRef, useState } from "react";

/** The object URL of the newest file (show). The old URL ends when a new one replaces it, or with the component. */
export function useObjectUrl() {
  const [url, setUrl] = useState<string>();
  const live = useRef<string>(undefined);

  function end() {
    if (live.current) URL.revokeObjectURL(live.current);
    live.current = undefined;
  }

  function show(file: Blob) {
    end();
    live.current = URL.createObjectURL(file);
    setUrl(live.current);
    return live.current;
  }

  useEffect(() => end, []);
  return { url, show, isShown: () => live.current !== undefined };
}
