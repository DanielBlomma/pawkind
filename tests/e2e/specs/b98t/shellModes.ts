import { settings, type SettingName } from "../../../../apps/web/lib/settings";

const on = (...names: SettingName[]) => Object.fromEntries(names.map((name) => [settings[name].key, settings[name].on]));

/** B-98: the setting modes of the shell checks, also Larger text in the row layout and with high contrast. */
export const shellModes = [
  { name: "standard", storage: {} },
  { name: "all settings on", storage: on("contrast", "largeText", "simplified", "reducedMotion") },
  { name: "Larger text", storage: on("largeText") },
  { name: "Larger text and high contrast", storage: on("largeText", "contrast") },
  { name: "Simplified view", storage: on("simplified") },
] as const;
