const black = "3px solid #000";

/** B-168 K2: known outlines in other markup: a link on 2 lines, and a button that contain: paint clips at the bottom. */
export const markup = [
  { name: "a link on 2 lines", outline: black, radius: "0", layers: [], pass: true, html: '<p style="position:absolute;left:100px;top:100px;width:90px;font:20px/28px sans-serif"><a href="#">Vaccines for Milo</a></p>' },
  {
    name: "an outline that contain: paint clips at the bottom",
    outline: black,
    radius: "0",
    layers: [],
    pass: false,
    html: '<div style="position:absolute;left:80px;top:80px;width:200px;height:66px;contain:paint"><button style="left:20px;top:20px">Test</button></div>',
  },
];
