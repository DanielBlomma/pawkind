import { expect } from "vitest";

/** Helpers of demo-drawings.test.ts. */

export type Box = { left: number; top: number; right: number; bottom: number };

export const number = (element: Element, name: string) => Number(element.getAttribute(name) ?? 0);

/** The points of a path with only absolute M, L, Q and Z commands. A quadratic curve stays inside the hull of its points. */
export function pathPoints(data: string): [number, number][] {
  expect(data, `path "${data}" has only the commands M, L, Q and Z`).toMatch(/^[MLQZ\d\s.,-]*$/);
  const values = (data.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  expect(values.length % 2, `path "${data}" has pairs of coordinates`).toBe(0);
  return values.flatMap((value, index) => (index % 2 === 0 ? [[value, values[index + 1]] as [number, number]] : []));
}
