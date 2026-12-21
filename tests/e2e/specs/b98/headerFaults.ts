import type { headerParts } from "./headerParts";

type Box = { left: number; right: number; top: number; bottom: number };

const inside = (box: Box, area: Box) =>
  box.left >= area.left && box.right <= area.right && box.top >= area.top && box.bottom <= area.bottom;

const shared = (a: Box, b: Box) =>
  Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);

/**
 * The faults of the header parts: a part that does not show, is outside the header or the window (all four edges),
 * is cut by a container, or overlaps another part.
 */
export function headerFaults({ areas, parts }: ReturnType<typeof headerParts>) {
  const faults = parts.flatMap(({ name, box, shown, cuts }) =>
    [...(shown ? [] : ["hidden"]), ...(areas.every((area) => inside(box, area)) ? [] : ["outside"]), ...cuts].map(
      (fault) => `${name}: ${fault}`,
    ),
  );
  const overlaps = parts.flatMap((a, index) =>
    parts.slice(index + 1).filter((b) => shared(a.box, b.box)).map((b) => `${a.name} | ${b.name}`),
  );
  return [...faults, ...overlaps];
}
