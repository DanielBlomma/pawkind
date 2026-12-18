import { fontFamily } from "../scales";
import { type Candidate, statusColors } from "./shared";

/** Terracotta and cream, white cards with a soft shadow, Lora for the headings. */
export const warmClay: Candidate = {
  name: "Warm Clay",
  fontFamily,
  headingFontFamily: `Lora, Georgia, ${fontFamily}`,
  h1: "fontSize3xl",
  h2: "fontSizeXl",
  controlRadius: "radiusMedium",
  cardRadius: "radiusLarge",
  cardShadow: "shadowMedium",
  theme: {
    ...statusColors,
    surface: "#FBF5EE",
    surfaceRaised: "#FFFFFF",
    foreground: "#2B211C",
    foregroundMuted: "#5C4D44",
    primaryAction: "#A3402A",
    onPrimaryAction: "#FFFFFF",
    link: "#9A3A25",
    border: "#8A776B",
    focus: "#1D5E78",
    info: "#1D5E78",
    infoSurface: "#E7F1F5",
    disabledSurface: "#EEE7DF",
    disabledForeground: "#5A514B",
    disabledBorder: "#8E857E",
  },
};
