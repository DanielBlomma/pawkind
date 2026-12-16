import { themeNames, type ThemeName } from "@pawkind/design-system";

/** The localStorage key of the theme choice. The choice stays in the browser only (memory #2128). */
export const themeStorageKey = "pawkind-theme";

export function isThemeName(value: unknown): value is ThemeName {
  return themeNames.includes(value as ThemeName);
}

/** Sets the saved theme on <html> before the first paint. The layout puts this script in <head>. */
export const themeScript = `try{var t=localStorage.getItem(${JSON.stringify(themeStorageKey)});if(t&&t!=="default"&&${JSON.stringify(themeNames)}.indexOf(t)>-1)document.documentElement.dataset.theme=t}catch(e){}`;
