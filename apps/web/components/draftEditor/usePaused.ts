import { useEffect, useState } from "react";

const pauseMs = 1000;

/** The value at the last pause: after 1 s without a change. */
export function usePaused(value: string): string {
  const [paused, setPaused] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setPaused(value), pauseMs);
    return () => clearTimeout(timer);
  }, [value]);
  return paused;
}
