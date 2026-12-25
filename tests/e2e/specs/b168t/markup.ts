const black = "3px solid #000";

/** A link on 2 lines in a monospace font (12 px for each letter): the short line "Milo" ends near x 148. */
const two = (css: string) =>
  `<p style="position:absolute;left:100px;top:100px;margin:0;font:20px/32px monospace;${css}"><a href="#">Vaccines for<br>Milo</a></p>`;

/** B-168 K2: known outlines in other markup and at the top edge of the window. */
export const markup = [
  { name: "a link on 2 lines", outline: black, radius: "0", layers: [], pass: true, html: '<p style="position:absolute;left:100px;top:100px;width:90px;font:20px/28px sans-serif"><a href="#">Vaccines for Milo</a></p>' },
  { name: "a 3 px outline with its outer row outside the window", outline: `${black};top:4px`, radius: "0", layers: [], pass: true },
  { name: "a 2 px outline at y 3.75 px", outline: "2px solid #000;top:3.75px", radius: "0", layers: [], pass: true },
  { name: "a 2 px outline with one row outside the window", outline: "2px solid #000;top:3px", radius: "0", layers: [], pass: false },
  { name: "a 2-line link", outline: black, radius: "0", layers: [], pass: true, html: two("") },
  { name: "a 2-line link with 12 px of its short line covered", outline: black, radius: "0", layers: [[150, 132, 8, 12]], pass: false, html: two("") },
  { name: "a 2-line link that contain: paint clips", outline: black, radius: "0", layers: [], pass: false, html: two("contain:paint;height:50px") },
  {
    name: "an outline that contain: paint clips at the bottom",
    outline: black,
    radius: "0",
    layers: [],
    pass: false,
    html: '<div style="position:absolute;left:80px;top:80px;width:200px;height:66px;contain:paint"><button style="left:20px;top:20px">Test</button></div>',
  },
];
