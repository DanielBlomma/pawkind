import { mapColors } from "./mapColors";

/**
 * The extra colours of the dark parts of Discover in Daniel's artifact (docs/design/artifact, B-96), as hex
 * values. Each transparent colour of the artifact is the opaque colour that it shows (#2808). A dark section (pk-dark)
 * and a cream section (pk-cream) get them in the default theme, and the high-contrast theme maps each one to a high-contrast value.
 */
export const discoverColors = {
  lead: "#C9D6CE", // The hero lead text.
  outline: "#5F675D", // The border of the outline hero link, 3:1 on the hero.
  storySurface: "#0B2A20", // The background of Chapter 01.
  storyText: "#B8C9BF", // The text of Chapter 01 and of a done scene.
  light: "#DCE5DF", // The light text of the film panel.
  top: "#E3E8E4", // The top row of the film photo and the Demo tags.
  tagBorder: "#7B7872", // The border of a Demo tag.
  dim: "#8FA79A", // The text of a scene to come.
  sceneSurface: "#171106", // The current scene.
  sceneBorder: "#664C1B", // The current scene: decoration in the default theme, not a CSS border.
  ok: "#7FD1A4", // The shield icon of the verified need.
  live: "#E35D3B", // The live dot (decoration).
  howLine: "#1F2D24", // The lines between the steps of How it works (decoration).
  shelterCard: "#103828", // The card for shelters.
  sponsorCard: "#E3A93B", // The card for sponsors.
  sponsorText: "#10241B", // The title of the card for sponsors.
  sponsorLabel: "#4A3208", // The label of the card for sponsors.
  sponsorMuted: "#2E2208", // The text of the card for sponsors.
  cardPhoto: "#DCE6DF", // The photo area of a campaign card, in the cream section.
  ...mapColors,
  barTrack: "#ECE5D6", // The track of a progress bar in the cream section (decoration).
  barFill: "#0B2A20", // The fill of a progress bar in the cream section (decoration).
};

export type DiscoverColor = keyof typeof discoverColors;
