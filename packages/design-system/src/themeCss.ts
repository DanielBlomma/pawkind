import { defaultTheme } from "./themes/default";
import { highContrastTheme } from "./themes/highContrast";
import { fontFamily, sizes } from "./scales";

const cssName = (token: string) => `--pk-color-${token.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
const sizeName = (token: string) => `--pk-${token.replace(/[A-Z0-9]/g, (c) => `-${c.toLowerCase()}`)}`;

const declarations = (values: Record<string, string>, name: (token: string) => string) =>
  Object.entries(values)
    .map(([token, value]) => `${name(token)}:${value};`)
    .join("");

/** The CSS custom properties for each theme. The default theme is on :root. */
export function themeCss(): string {
  const root = `:root{${declarations(defaultTheme, cssName)}${declarations(sizes, sizeName)}--pk-font-family:${fontFamily};}`;
  const highContrast = `[data-theme="high-contrast"]{${declarations(highContrastTheme, cssName)}}`;
  return root + highContrast;
}
