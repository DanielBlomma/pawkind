/**
 * B-168 K2: known outlines. The button is at 100, 100, 120 × 44 px, outline offset 2 px, on white (or html, in markup.ts). A layer
 * is a white box [left, top, width, height, opacity] above the outline.
 */
const black = "3px solid #000";

export const cases = [
  { name: "a 12 px gap", outline: black, radius: "0", layers: [[150, 90, 12, 12]], pass: false },
  { name: "a round 2 px outline at 3.03:1", outline: "2px solid #949494", radius: "999px", layers: [], pass: true },
  { name: "a 3 px outline at 2.995:1", outline: "3px solid #959595", radius: "8px", layers: [], pass: false },
  { name: "a 1 px black outline", outline: "1px solid #000", radius: "8px", layers: [], pass: false },
  { name: "a round outline at y 100.53 px", outline: "3px solid #000;top:100.53px", radius: "999px", layers: [], pass: true },
  { name: "a translucent outline", outline: "3px solid rgba(0, 0, 0, 0.25)", radius: "8px", layers: [], pass: false },
  { name: "a 2 px outline with its outer row hidden", outline: "2px solid #000", radius: "0", layers: [[100, 96, 118, 1]], pass: false },
  { name: "3 px gaps on top and bottom", outline: black, radius: "0", layers: [[200, 90, 3, 8], [120, 145, 3, 6]], pass: false },
  { name: "3 px holes on the top side", outline: black, radius: "0", layers: [[120, 90, 3, 8], [150, 90, 3, 8], [180, 90, 3, 8]], pass: false },
  { name: "a 2 px outline at y 100.53 px with one row hidden", outline: "2px solid #000;top:100.53px", radius: "0", layers: [[100, 96, 118, 2]], pass: false },
  { name: "a 2 px outline with one row at 1.25:1", outline: "2px solid #000", radius: "0", layers: [[100, 96, 118, 1, 0.9]], pass: false },
  { name: "a 3 px outline with its outer row hidden", outline: black, radius: "0", layers: [[100, 95, 118, 1]], pass: true },
];
