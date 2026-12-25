const black = "3px solid #000";

/** B-168 K2: known outlines at the corners and at the top edge of the window (the button of cases.ts). */
export const edges = [
  { name: "a 6 px outline with one 6 × 6 px corner covered", outline: "6px solid #000", radius: "0", layers: [[92, 92, 6, 6]], pass: false },
  {
    name: "a 3 px outline with its 4 corners covered",
    outline: black,
    radius: "0",
    layers: [[95, 95, 3, 3], [222, 95, 3, 3], [95, 146, 3, 3], [222, 146, 3, 3]],
    pass: false,
  },
  { name: "a 3 px outline with its outer row outside the window", outline: `${black};top:4px`, radius: "0", layers: [], pass: true },
  { name: "a 2 px outline at y 3.75 px", outline: "2px solid #000;top:3.75px", radius: "0", layers: [], pass: true },
  { name: "a 2 px outline with one row outside the window", outline: "2px solid #000;top:3px", radius: "0", layers: [], pass: false },
];
