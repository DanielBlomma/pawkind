import { useSyncExternalStore } from "react";

import { isSettingOn, settingsEvent, type SettingName } from "./settings";

function subscribe(onChange: () => void) {
  window.addEventListener(settingsEvent, onChange);
  return () => window.removeEventListener(settingsEvent, onChange);
}

/** The current state of a setting. It reads <html>, so all controls of the same setting agree. */
export function useSetting(name: SettingName): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isSettingOn(name),
    () => false,
  );
}
