import { expect, type Locator } from "@playwright/test";

import { drawnBar } from "./drawnBar";

export type BarColours = { card: string; track: string; fill: string };

/** The bar has the fill colour for the percent of the card text and the track colour for the rest. Gives the percent. */
export async function expectBar(item: Locator, { card, track, fill }: BarColours) {
  const percent = Math.min(Number.parseInt(await item.locator(".card-percent").innerText(), 10), 100);
  const drawn = await drawnBar(item);
  expect(drawn.card).toBe(card);
  // The text is a rounded percent, and the round ends of the bar and of the fill are soft.
  const end = (drawn.row.length * percent) / 100;
  const soft = drawn.row.length / 200 + 2;
  const raised = drawn.row.slice(2, Math.max(2, Math.floor(end - soft)));
  const rest = drawn.row.slice(percent === 0 ? 2 : Math.ceil(end + soft), -2);
  expect([...new Set(raised)], `the raised part of ${percent}%`).toEqual(raised.length ? [fill] : []);
  expect([...new Set(rest)], `the empty part of ${percent}%`).toEqual(rest.length ? [track] : []);
  return percent;
}
