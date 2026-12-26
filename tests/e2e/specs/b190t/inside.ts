import { expect } from "@playwright/test";

import type { Colours } from "./filled";
import { each, type Drawn } from "./picture";

/** The pixels that are fully outside the box of the bar: above, below, left and right. */
const outside = ({ rows, left, right, top, bottom }: Drawn) =>
  rows.flatMap((row, y) => row.filter((_, x) => y + 1 <= top || y >= bottom || x + 1 <= left || x >= right));

/** The card is on each side of the bar: no part of the fill or of the track is outside the box of the bar. */
export function expectInside(bar: Drawn, { card }: Colours) {
  expect(each(outside(bar)), "the pixels around the bar").toEqual([card]);
}
