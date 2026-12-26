import { expect } from "@playwright/test";

import { filled, type Colours } from "./filled";
import { each, hex, type Drawn } from "./picture";

/** The pixels of the middle row of the bar, without the 3 px of each round end. */
function middle({ rows, left, right, top, bottom }: Drawn) {
  const row = rows[Math.floor((top + bottom) / 2)];
  return { row, from: Math.ceil(left) + 3, to: Math.floor(right) - 3 };
}

/** The fill starts at the left and has the width of the ratio of the API, and the rest is the track. */
export function expectWidth(bar: Drawn, ratio: number, colours: Colours) {
  const { row, from, to } = middle(bar);
  const width = (bar.right - bar.left) * Math.min(ratio, 1);
  expect(Math.abs(filled(bar, colours) - width), `the fill for ${ratio} is ${width} px`).toBeLessThanOrEqual(1.5);
  // The pixel in the centre of the fill, also when the fill is only 3 px wide (1 %).
  if (ratio > 0) expect(hex(row[Math.floor(bar.left + width / 2)]), `the centre of the fill for ${ratio}`).toBe(colours.fill);
  const end = Math.min(to, bar.left + width);
  const raised = row.slice(from, Math.max(from, Math.floor(end) - 2));
  const rest = row.slice(Math.max(from, Math.ceil(end) + 2), to);
  expect(each(raised), `the raised part of ${ratio}`).toEqual(raised.length ? [colours.fill] : []);
  expect(each(rest), `the empty part of ${ratio}`).toEqual(rest.length ? [colours.track] : []);
}
