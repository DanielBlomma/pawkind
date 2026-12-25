import { useMemo, useSyncExternalStore } from "react";

import { readDemoText } from "./demoStore";
import { subscribeDemo } from "./demoSubscribe";
import { parseDemo } from "./demoParse";
import type { DemoData } from "./demoTypes";

/**
 * The demo data of this browser. It changes after each change in this tab or another tab. The server has no
 * localStorage, so it renders no demo data (null), and the browser then adds it.
 */
export function useDemoStore(): DemoData | null {
  const text = useSyncExternalStore(subscribeDemo, readDemoText, () => undefined);
  return useMemo(() => (text === undefined ? null : parseDemo(text)), [text]);
}
