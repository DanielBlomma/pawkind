import { creamSectionTheme } from "./themes/creamSection";
import { darkSectionTheme } from "./themes/darkSection";
import { defaultTheme } from "./themes/default";
import { discoverColors } from "./themes/discover";
import { discoverHighContrast } from "./themes/discoverHighContrast";
import { highContrastTheme } from "./themes/highContrast";
import { fontDisplay, fontFamily, fontMono, sizes } from "./scales";

const cssName = (token: string) => `--pk-color-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
const sizeName = (token: string) => `--pk-${token.replace(/[A-Z0-9]/g, (c) => `-${c.toLowerCase()}`)}`;

const declarations = (values: Record<string, string>, name: (token: string) => string) =>
  Object.entries(values)
    .map(([token, value]) => `${name(token)}:${value};`)
    .join("");

/**
 * The CSS custom properties for each theme. The default theme is on :root. A dark section (class pk-dark) gets the
 * dark section colours and a cream section (class pk-cream) the cream section colours, both with the extra Discover
 * colours, but in the high-contrast theme both keep the high-contrast colours.
 */
export function themeCss(): string {
  const root = `:root{${declarations(defaultTheme, cssName)}${declarations(sizes, sizeName)}--pk-font-family:${fontFamily};--pk-font-display:${fontDisplay};--pk-font-mono:${fontMono};}`;
  const dark = `.pk-dark{${declarations({ ...darkSectionTheme, ...discoverColors }, cssName)}}`;
  const cream = `.pk-cream{${declarations({ ...creamSectionTheme, ...discoverColors }, cssName)}}`;
  const highContrast = declarations({ ...highContrastTheme, ...discoverHighContrast }, cssName);
  const sections = '[data-theme="high-contrast"] .pk-dark,[data-theme="high-contrast"] .pk-cream';
  return `${root}${dark}${cream}[data-theme="high-contrast"]{${highContrast}}${sections}{${highContrast}}`;
}
