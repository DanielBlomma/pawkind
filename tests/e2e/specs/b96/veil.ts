/** A 70 % veil as the first gradient of a photo overlay, as in the app, so Chromium blends it in the same way. */
const veil = (rgb: string, fades: string) =>
  `background: linear-gradient(rgba(${rgb}, 0.7), rgba(${rgb}, 0.7)), ${fades} !important;`;
const fade = (rgb: string, angle: string, from: string, to: string) =>
  `linear-gradient(${angle}, rgba(${rgb}, ${from}) 0%, rgba(${rgb}, 0) ${to})`;

/** The overlays of the artifact hero photo and Chapter 01 photo, with the veil (#2808). */
export const heroVeil = veil(
  "7, 23, 15",
  `linear-gradient(90deg, rgb(7, 23, 15) 0%, rgba(7, 23, 15, 0.85) 18%, rgba(7, 23, 15, 0) 55%), ${fade("7, 23, 15", "0deg", "0.9", "35%")}`,
);
export const storyVeil = veil("0, 0, 0", `${fade("0, 0, 0", "0deg", "0.85", "55%")}, ${fade("0, 0, 0", "90deg", "0.55", "45%")}`);
