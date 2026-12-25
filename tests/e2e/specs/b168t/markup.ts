const black = "3px solid #000";

/**
 * A link on 2 lines ("Milo" is short). With top, the script scrolls the long page until the first line is at y top.
 * With cover, a white box covers 12 px of the right edge of the short line. Thus no font size matters.
 */
const two = ({ css = "", link = "", top = 0, cover = false }) =>
  `<p style="position:absolute;left:100px;top:100px;margin:0;font:20px/32px monospace;${css}"><a href="#" style="${link}">` +
  `Vaccines for<br>Milo</a></p><script>const r = [...document.querySelector("a").getClientRects()]; const l = r.at(-1);` +
  `if (${top}) { document.body.style.height = "3000px"; scrollTo(0, r[0].top - ${top}); }` +
  `if (${cover}) document.body.insertAdjacentHTML("beforeend", \`<div style="position:absolute;left:\${l.right + 1}px;` +
  `top:\${l.top + 4}px;width:8px;height:12px;background:#fff"></div>\`);</script>`;

/** B-168 K2: known outlines of a 2-line link, and of a button that contain: paint clips. */
export const markup = [
  { name: "a 2-line link", outline: black, radius: "0", layers: [], pass: true, html: two({}) },
  { name: "a 2-line link with 12 px of its short line covered", outline: black, radius: "0", layers: [], pass: false, html: two({ cover: true }) },
  { name: "a 2-line link that contain: paint clips", outline: black, radius: "0", layers: [], pass: false, html: two({ css: "contain:paint;height:50px" }) },
  { name: "a 2-line link with a clip on itself", outline: black, radius: "0", layers: [], pass: false, html: two({ link: "clip-path:inset(0)" }) },
  { name: "a 2-line 2 px link with one row above the window", outline: "2px solid #000", radius: "0", layers: [], pass: false, html: two({ top: 3 }) },
  {
    name: "an outline that contain: paint clips at the bottom",
    outline: black,
    radius: "0",
    layers: [],
    pass: false,
    html: '<div style="position:absolute;left:80px;top:80px;width:200px;height:66px;contain:paint"><button style="left:20px;top:20px">Test</button></div>',
  },
];
