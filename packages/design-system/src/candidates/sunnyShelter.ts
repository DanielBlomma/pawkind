import { fontFamily } from "../scales";
import { type Candidate, statusColors } from "./shared";

/** Deep teal with a marigold accent, large round cards, Nunito for all text. */
export const sunnyShelter: Candidate = {
  name: "Sunny Shelter",
  fontFamily: `Nunito, ${fontFamily}`,
  headingFontFamily: `Nunito, ${fontFamily}`,
  h1: "fontSize4xl",
  h2: "fontSizeXl",
  controlRadius: "radiusMedium",
  cardRadius: "radiusXl",
  cardShadow: "shadowMedium",
  theme: {
    ...statusColors,
    surface: "#FFF8EA",
    surfaceRaised: "#FFFFFF",
    foreground: "#1D2833",
    foregroundMuted: "#4A5663",
    primaryAction: "#0D5C6B",
    onPrimaryAction: "#FFFFFF",
    link: "#0D5C6B",
    border: "#7D7766",
    focus: "#B3471B",
    info: "#0D5C6B",
    infoSurface: "#E3F2F3",
    disabledSurface: "#F0EADB",
    disabledForeground: "#565A5E",
    disabledBorder: "#8C8A82",
  },
};
