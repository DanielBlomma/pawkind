import { expect } from "@playwright/test";

import { contrastRatio, minimumRatio } from "../../../../packages/design-system/src/index";
import { hex, type Drawn } from "../b190t/picture";

/** The drawn colours of the middle row, 4 px from the left end and 4 px from the right end of the bar. */
export function ends({ rows, left, right, top, bottom }: Drawn) {
  const row = rows[Math.floor((top + bottom) / 2)];
  return { start: hex(row[Math.floor(left) + 4]), end: hex(row[Math.ceil(right) - 4]) };
}

/** In a bar that is partly full, the fill at the left has 3:1 or more to the track at the right. */
export function expectContrast(bar: Drawn, name: string) {
  const { start, end } = ends(bar);
  expect(contrastRatio(start, end), `${name}: ${start} on ${end}`).toBeGreaterThanOrEqual(minimumRatio.ui);
}
