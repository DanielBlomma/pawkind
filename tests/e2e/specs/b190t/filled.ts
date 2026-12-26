import type { Drawn } from "./picture";

export type Colours = { card: string; track: string; fill: string };

/** The width of the fill in the middle row, in px. A soft pixel counts as the part of it that has the fill colour. */
export function filled({ rows, left, right, top, bottom }: Drawn, { track, fill }: Colours) {
  const [none, full] = [track, fill].map((colour) => Number.parseInt(colour.slice(1, 3), 16));
  const row = rows[Math.floor((top + bottom) / 2)].slice(Math.floor(left), Math.ceil(right));
  return row.reduce((sum, [red]) => sum + Math.max(0, (red - none) / (full - none)), 0);
}
