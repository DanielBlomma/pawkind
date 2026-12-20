/**
 * The extra colours of the Discover hero and Chapter 01 in Daniel's artifact (docs/design/artifact, B-96), as hex
 * values. Each transparent colour of the artifact is the opaque colour that it shows (#2808). A dark section (pk-dark)
 * gets them in the default theme, and the high-contrast theme maps each one to a high-contrast value.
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
};

export type DiscoverColor = keyof typeof discoverColors;

/** The high-contrast value of each Discover colour: black text and borders on white. */
export const discoverHighContrast: Record<DiscoverColor, string> = {
  lead: "#000000",
  outline: "#000000",
  storySurface: "#FFFFFF",
  storyText: "#000000",
  light: "#000000",
  top: "#000000",
  tagBorder: "#000000",
  dim: "#1A1A1A",
  sceneSurface: "#FFFFFF",
  sceneBorder: "#000000",
  ok: "#0A3F1E",
  live: "#8B0000",
};
