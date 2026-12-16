/**
 * The accessibility settings. Each setting is on or off and shows as a data attribute on <html>.
 * The choice stays in localStorage only (memory #2128). Without a choice, the OS media query decides.
 */
export interface Setting {
  /** The localStorage key. */
  key: string;
  /** The data attribute on <html>, as a dataset name. */
  attribute: string;
  /** The value of the attribute and of localStorage when the setting is on. */
  on: string;
  /** The value of localStorage when the user switched the setting off. */
  off: string;
  /** The OS media query that gives the default. Without it, the default is off. */
  query?: string;
}

export const settings = {
  // The key is the key of the theme select of task 10, so a saved theme stays.
  contrast: {
    key: "pawkind-theme",
    attribute: "theme",
    on: "high-contrast",
    off: "default",
    query: "(prefers-contrast: more)",
  },
  largeText: { key: "pawkind-text-size", attribute: "textSize", on: "large", off: "standard" },
  simplified: { key: "pawkind-view", attribute: "view", on: "simple", off: "standard" },
  reducedMotion: {
    key: "pawkind-motion",
    attribute: "motion",
    on: "reduce",
    off: "standard",
    query: "(prefers-reduced-motion: reduce)",
  },
} as const satisfies Record<string, Setting>;

export type SettingName = keyof typeof settings;

export const settingNames = Object.keys(settings) as SettingName[];

/** The event that tells the controls that a setting changed. */
export const settingsEvent = "pawkind-settings-change";

export function isSettingOn(name: SettingName): boolean {
  const setting = settings[name];
  return document.documentElement.dataset[setting.attribute] === setting.on;
}

export function setSetting(name: SettingName, on: boolean) {
  const setting = settings[name];
  if (on) {
    document.documentElement.dataset[setting.attribute] = setting.on;
  } else {
    delete document.documentElement.dataset[setting.attribute];
  }
  try {
    localStorage.setItem(setting.key, on ? setting.on : setting.off);
  } catch {
    // The browser can block localStorage. Then the choice applies to this page only.
  }
  window.dispatchEvent(new Event(settingsEvent));
}

/**
 * Sets the attributes on <html> before the first paint. The layout puts this script in <head>.
 * A saved "on" or "off" value wins. Else the OS media query decides. Also without localStorage, the OS decides.
 */
export const settingsScript = `try{var d=document.documentElement.dataset,s=${JSON.stringify(settings)};for(var n in s){var x=s[n],v=null;try{v=localStorage.getItem(x.key)}catch(e){}if(v===x.on||(v!==x.off&&x.query&&matchMedia(x.query).matches))d[x.attribute]=x.on}}catch(e){}`;
