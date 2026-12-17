import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False in the server HTML and during the hydration, true after the hydration.
 * A submit button that needs the page scripts is disabled until then, because a native form submission loses the choice.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
