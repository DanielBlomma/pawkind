import type { ThemeName } from "../../../../packages/design-system/src/index";
import type { Colours } from "../b190t/filled";

/** The drawn colours of the bars on the map card (B-200): rgb(227, 169, 59) on rgb(44, 78, 63) in the default theme. */
export const colours: Record<ThemeName, Colours> = {
  default: { card: "#103828", track: "#2C4E3F", fill: "#E3A93B" },
  "high-contrast": { card: "#FFFFFF", track: "#E0E0E0", fill: "#000000" },
};
