import { expect } from "@playwright/test";

import type { Colours } from "../b190t/filled";
import { hex, type Drawn } from "../b190t/picture";

const channels = (colour: string) => [...Buffer.from(colour.slice(1), "hex")];

/** No pixel outside the box of the bar has a part of the fill or the track. The browser rounds the card colour by 1. */
export function expectAround({ rows, left, right, top, bottom }: Drawn, { card }: Colours) {
  const outside = rows.flatMap((row, y) => row.filter((_, x) => y + 1 <= top || y >= bottom || x + 1 <= left || x >= right));
  const wrong = outside.filter((pixel) => pixel.some((value, i) => Math.abs(value - channels(card)[i]) > 2));
  expect(outside.length).toBeGreaterThan(0);
  expect([...new Set(wrong.map(hex))], "the colours around the bar that are not the card").toEqual([]);
}
