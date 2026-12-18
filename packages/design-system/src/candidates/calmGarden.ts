import { fontFamily } from "../scales";
import { type Candidate, statusColors } from "./shared";

/** Sage green and sand, round buttons, flat cards, Atkinson Hyperlegible for all text. */
export const calmGarden: Candidate = {
  name: "Calm Garden",
  fontFamily: `"Atkinson Hyperlegible", ${fontFamily}`,
  headingFontFamily: `"Atkinson Hyperlegible", ${fontFamily}`,
  h1: "fontSize2xl",
  h2: "fontSizeLarge",
  controlRadius: "radiusPill",
  cardRadius: "radiusLarge",
  cardShadow: "shadowSmall",
  theme: {
    ...statusColors,
    surface: "#F3F1E8",
    surfaceRaised: "#FFFFFF",
    foreground: "#1E2A23",
    foregroundMuted: "#4A574F",
    primaryAction: "#2E6A4E",
    onPrimaryAction: "#FFFFFF",
    link: "#2E6A4E",
    border: "#7B867F",
    focus: "#A8501C",
    info: "#2C5F7C",
    infoSurface: "#E8F0F5",
    disabledSurface: "#E9E6DE",
    disabledForeground: "#555B57",
    disabledBorder: "#7F8580",
  },
};
